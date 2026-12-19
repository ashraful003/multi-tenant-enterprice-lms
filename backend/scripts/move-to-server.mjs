// Moves the project's database from the project-only server (port 5433) to the PostgreSQL server installed on
// this computer (port 5432), then points the API and the website at it.
//
//   node scripts/move-to-server.mjs
//
// It asks for the password of that server's superuser and does not keep it. Only the database "proshikhon" and
// the roles proshikhon_* are made there; nothing else on that server is touched. Nothing on the old server is
// deleted: it is left read-only, so nothing can be written to the copy that is no longer used.
// Restart the API and the website afterwards.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = process.env.BACKEND_ENV || join(root, '.env');
const webEnvFile = process.env.WEB_ENV || resolve(root, '..', 'web', '.env.local');
const workDir = process.env.MOVE_DIR || join(root, '.data', 'move');
const targetPort = process.env.TARGET_PORT || '5432';
const superuser = process.env.TARGET_SUPERUSER || 'postgres';
const host = '127.0.0.1';

const binDir =
  process.env.PG_BIN ||
  ['18', '17', '16']
    .map((v) => `C:\\Program Files\\PostgreSQL\\${v}\\bin`)
    .find((dir) => existsSync(dir)) ||
  '';
const tool = (name) => (binDir ? join(binDir, name) : name);

const secrets = new Set();
const hide = (text) => [...secrets].reduce((t, s) => (s ? t.split(s).join('***') : t), String(text));

function run(name, args, password, input) {
  const result = spawnSync(tool(name), args, {
    encoding: 'utf8',
    input,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, PGPASSWORD: password, PGCONNECT_TIMEOUT: '10' },
  });
  if (result.status !== 0) {
    throw new Error(hide(result.stderr || result.stdout || result.error?.message || `${name} failed`).trim());
  }
  return result.stdout;
}

const connection = (server) => ['-w', '-h', host, '-p', server.port, '-U', server.user];

const sql = (server, database, text) =>
  run(
    'psql',
    [...connection(server), '-X', '-q', '-At', '-F', '\t', '-v', 'ON_ERROR_STOP=1', '-d', database, '-f', '-'],
    server.password,
    text,
  ).trim();

const lines = (text) => text.split(/\r?\n/).filter(Boolean);
const quote = (value) => `'${value.replace(/'/g, "''")}'`;

function readUrls(file, keys) {
  if (!existsSync(file)) throw new Error(`${file} is missing`);
  const text = readFileSync(file, 'utf8');
  return keys.map((key) => {
    const value = text.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '');
    if (!value) throw new Error(`${key} is not in ${file}`);
    const url = new URL(value);
    const found = {
      key,
      file,
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      port: url.port || '5432',
      database: url.pathname.slice(1),
    };
    if (!/^[a-z_][a-z0-9_]*$/.test(found.user) || !/^[a-z_][a-z0-9_]*$/.test(found.database)) {
      throw new Error(`${key} has an unexpected role or database name`);
    }
    return found;
  });
}

function askHidden(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error('Run this in a terminal: it has to ask for a password.');
  return new Promise((done, cancel) => {
    let value = '';
    const finish = () => {
      stdin.off('data', read);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const read = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          finish();
          return done(value);
        }
        if (ch === '\u0003') {
          finish();
          return cancel(new Error('Cancelled. Nothing was changed.'));
        }
        if (ch === '\b' || ch === '\u007f') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdout.write(question);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.on('data', read);
    stdin.resume();
  });
}

async function signIn() {
  const given = process.env.TARGET_PASSWORD;
  for (let attempt = 1; ; attempt++) {
    const password = given ?? (await askHidden(`Password of "${superuser}" on port ${targetPort} (not shown): `));
    secrets.add(password);
    const server = { port: targetPort, user: superuser, password };
    try {
      sql(server, 'postgres', 'SELECT 1;');
      return server;
    } catch (e) {
      if (given !== undefined || attempt >= 3 || !/password authentication failed|no password supplied/.test(e.message)) {
        throw e;
      }
      console.log('That password was not accepted. Try again.');
    }
  }
}

/** Every table with its number of rows, and the rules that guard them. */
function contents(server, database) {
  const counters = lines(
    sql(
      server,
      database,
      `SELECT format('SELECT %L, count(*) FROM %I.%I', schemaname || '.' || tablename, schemaname, tablename)
       FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema');`,
    ),
  );
  const counts = lines(sql(server, database, `${counters.join(' UNION ALL ')} ORDER BY 1;`));
  const guards = sql(
    server,
    database,
    `SELECT (SELECT count(*) FROM pg_policies),
            (SELECT count(*) FROM pg_class WHERE relforcerowsecurity),
            (SELECT count(*) FROM pg_indexes WHERE schemaname IN ('public', 'web')),
            (SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace
             WHERE n.nspname IN ('public', 'web'));`,
  );
  const rows = counts.reduce((sum, line) => sum + Number(line.split('\t')[1]), 0);
  return { counts, guards, rows };
}

async function main() {
  const urls = [
    ...readUrls(envFile, ['DATABASE_URL', 'MIGRATION_DATABASE_URL', 'PLATFORM_DATABASE_URL']),
    ...readUrls(webEnvFile, ['WEB_DATABASE_URL']),
  ];
  urls.forEach((u) => secrets.add(u.password));
  const [app, owner, platform, web] = urls;
  const database = app.database;

  if (urls.every((u) => u.port === targetPort)) {
    return console.log(`The API and the website already use port ${targetPort}. Nothing to do.`);
  }
  if (urls.some((u) => u.port !== app.port || u.database !== database)) {
    throw new Error('The connection strings do not all point at the same database.');
  }

  const oldPassword = readFileSync(envFile, 'utf8').match(/^PG_SUPERUSER_PASSWORD=(.+)$/m)?.[1]?.trim();
  if (!oldPassword) throw new Error('PG_SUPERUSER_PASSWORD (of the old server) is not in backend/.env');
  secrets.add(oldPassword);
  const source = { port: app.port, user: 'postgres', password: oldPassword };
  try {
    sql(source, database, 'SELECT 1;');
  } catch (e) {
    throw new Error(`Cannot read the old database on port ${source.port}: npm run db:local -- start\n${e.message}`);
  }

  const target = await signIn();
  if (sql(target, 'postgres', 'SELECT rolsuper FROM pg_roles WHERE rolname = current_user;') !== 't') {
    throw new Error(`"${target.user}" is not a superuser on port ${targetPort}.`);
  }
  const major = (server) => Math.floor(Number(sql(server, 'postgres', 'SHOW server_version_num;')) / 10000);
  if (major(target) < major(source)) throw new Error(`The server on port ${targetPort} is older than the data.`);

  const exists = sql(target, 'postgres', `SELECT 1 FROM pg_database WHERE datname = '${database}';`) === '1';
  if (exists) {
    const tables = Number(
      sql(
        target,
        database,
        "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema');",
      ),
    );
    if (tables) {
      throw new Error(`Port ${targetPort} already has a database "${database}" with ${tables} tables. Nothing was changed.`);
    }
  }

  // the same passwords as before, so only the port changes in the connection strings
  const roles = [
    [owner, 'CREATEDB NOBYPASSRLS'],
    [app, 'NOCREATEDB NOBYPASSRLS'],
    [platform, 'NOCREATEDB BYPASSRLS'],
    [web, 'NOCREATEDB NOBYPASSRLS'],
  ];
  for (const [role, rights] of roles) {
    const had = sql(target, 'postgres', `SELECT 1 FROM pg_roles WHERE rolname = '${role.user}';`) === '1';
    sql(
      target,
      'postgres',
      `${had ? 'ALTER' : 'CREATE'} ROLE ${role.user} WITH LOGIN NOSUPERUSER ${rights} PASSWORD ${quote(role.password)};`,
    );
    console.log(`role ${role.user}: ${had ? 'was already there, password and rights set' : 'created'}`);
  }

  // nothing may be written while the copy is made, or it would be left behind
  sql(source, 'postgres', `ALTER DATABASE ${database} SET default_transaction_read_only = on;`);
  let switched = false;
  try {
    sql(
      source,
      'postgres',
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${database}' AND pid <> pg_backend_pid();`,
    );
    mkdirSync(workDir, { recursive: true });
    const dump = join(workDir, `${database}.dump`);
    run('pg_dump', [...connection(source), '-Fc', '-f', dump, database], source.password);
    const before = contents(source, database);

    sql(
      target,
      'postgres',
      exists
        ? `ALTER DATABASE ${database} OWNER TO ${owner.user};`
        : `CREATE DATABASE ${database} OWNER ${owner.user} TEMPLATE template0 ENCODING 'UTF8' LOCALE_PROVIDER libc LOCALE 'C';`,
    );
    sql(
      target,
      'postgres',
      `GRANT CONNECT, CREATE ON DATABASE ${database} TO ${web.user};
       ALTER ROLE ${web.user} SET search_path = web;`,
    );
    run(
      'pg_restore',
      [...connection(target), '-d', database, '--exit-on-error', '--single-transaction', dump],
      target.password,
    );

    const after = contents(target, database);
    const differs = before.counts.filter((line) => !after.counts.includes(line));
    if (differs.length || before.counts.length !== after.counts.length || before.guards !== after.guards) {
      throw new Error(`The copy does not match the original (${differs.join(', ') || 'rules or tables differ'}).`);
    }
    for (const [role] of roles) sql({ ...role, port: targetPort }, database, 'SELECT 1;');
    console.log(`copied ${after.counts.length} tables, ${after.rows} rows; both sides match`);

    copyFileSync(envFile, join(workDir, 'backend.env.before'));
    copyFileSync(webEnvFile, join(workDir, 'web.env.local.before'));
    for (const file of [envFile, webEnvFile]) {
      let text = readFileSync(file, 'utf8');
      for (const u of urls.filter((u) => u.file === file)) {
        text = text.replace(new RegExp(`^(${u.key}=.*@[^:/@]+):${u.port}/`, 'm'), `$1:${targetPort}/`);
      }
      writeFileSync(file, text);
    }
    switched = true;
    console.log(`\nDONE. The API and the website are set to port ${targetPort}. Restart them.`);
  } finally {
    if (!switched) sql(source, 'postgres', `ALTER DATABASE ${database} RESET default_transaction_read_only;`);
  }
}

main().catch((e) => {
  console.error(`\nFAILED: ${hide(e.message)}`);
  process.exit(1);
});
