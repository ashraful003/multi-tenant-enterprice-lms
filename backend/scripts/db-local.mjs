// A project-only PostgreSQL for development, separate from any PostgreSQL already installed.
//   node scripts/db-local.mjs init    create the cluster, roles and database, and write backend/.env
//   node scripts/db-local.mjs start | stop | status
//   node scripts/db-local.mjs web     create the web app's role and schema, and write web/.env.local
//
// Three login roles, so that Row-Level Security really applies to the application:
//   proshikhon_owner     owns the schema and runs migrations (subject to RLS: it is FORCED)
//   proshikhon_app       what the API connects as; cannot bypass RLS
//   proshikhon_platform  bypasses RLS, only for platform-wide reports, seeding and data import
// A fourth one, proshikhon_web, belongs to the website: it owns the "web" schema (accounts, sign-in sessions,
// settings, notifications, studio and admin records) and can see nothing in the API's "public" schema.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, '.data', 'postgres');
const envFile = join(root, '.env');
const port = process.env.LOCAL_PG_PORT || '5433';
const database = 'proshikhon';

const binDir =
  process.env.PG_BIN ||
  ['18', '17', '16']
    .map((v) => `C:\\Program Files\\PostgreSQL\\${v}\\bin`)
    .find((dir) => existsSync(dir)) ||
  '';
const tool = (name) => (binDir ? join(binDir, name) : name);

function run(name, args, options = {}) {
  const result = spawnSync(tool(name), args, { encoding: 'utf8', ...options });
  if (result.status !== 0) {
    throw new Error(`${name} failed: ${result.stderr || result.stdout || result.error?.message}`);
  }
  return result.stdout;
}

const running = () => spawnSync(tool('pg_ctl'), ['status', '-D', dataDir]).status === 0;

function start() {
  if (running()) return console.log(`PostgreSQL already running on port ${port}`);
  // stdio must be ignored or the server keeps this process's pipes open
  run('pg_ctl', ['start', '-w', '-D', dataDir, '-l', join(root, '.data', 'postgres.log'), '-o', `-p ${port}`], {
    stdio: 'ignore',
  });
  console.log(`PostgreSQL started on port ${port}`);
}

function setEnv(values, file = envFile) {
  let text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const pattern = new RegExp(`^${key}=.*$`, 'm');
    text = pattern.test(text) ? text.replace(pattern, line) : `${text.replace(/\n?$/, '\n')}${line}\n`;
  }
  writeFileSync(file, text);
}

/** The website's own role and schema inside the project database. Safe to run again: the password is kept. */
function provisionWeb() {
  const superPassword = readFileSync(envFile, 'utf8').match(/^PG_SUPERUSER_PASSWORD=(.+)$/m)?.[1]?.trim();
  if (!superPassword) throw new Error('PG_SUPERUSER_PASSWORD is not in backend/.env (was the cluster made by "init"?)');
  const inUse = readFileSync(envFile, 'utf8').match(/^DATABASE_URL=.*@[^:/]+:(\d+)\//m)?.[1];
  if (inUse && inUse !== port) {
    throw new Error(`backend/.env uses the server on port ${inUse}: this command only prepares the one on ${port}.`);
  }
  start();
  const webEnvFile = resolve(root, '..', 'web', '.env.local');
  const kept = existsSync(webEnvFile)
    ? readFileSync(webEnvFile, 'utf8').match(/^WEB_DATABASE_URL=postgresql:\/\/proshikhon_web:([^@]+)@/m)?.[1]
    : undefined;
  const password = kept || randomBytes(18).toString('hex');
  const sql = `
    DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'proshikhon_web') THEN
        CREATE ROLE proshikhon_web LOGIN PASSWORD '${password}' NOSUPERUSER NOBYPASSRLS;
      ELSE
        ALTER ROLE proshikhon_web LOGIN PASSWORD '${password}';
      END IF;
    END $$;
    GRANT CONNECT, CREATE ON DATABASE ${database} TO proshikhon_web;
    CREATE SCHEMA IF NOT EXISTS web AUTHORIZATION proshikhon_web;
    ALTER ROLE proshikhon_web SET search_path = web;
    REVOKE ALL ON SCHEMA public FROM proshikhon_web;
  `;
  run('psql', ['-h', '127.0.0.1', '-p', port, '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    env: { ...process.env, PGPASSWORD: superPassword },
  });
  setEnv(
    { WEB_DATABASE_URL: `postgresql://proshikhon_web:${password}@127.0.0.1:${port}/${database}` },
    webEnvFile,
  );
  console.log('Role proshikhon_web and schema "web" are ready; WEB_DATABASE_URL is in web/.env.local');
}

function init() {
  if (existsSync(join(dataDir, 'PG_VERSION'))) {
    console.log('Cluster already exists; starting it.');
    return start();
  }
  mkdirSync(join(root, '.data'), { recursive: true });
  const secret = () => randomBytes(18).toString('hex');
  const passwords = { postgres: secret(), owner: secret(), app: secret(), platform: secret() };

  const passwordFile = join(root, '.data', 'pwfile');
  writeFileSync(passwordFile, passwords.postgres);
  try {
    run('initdb', [
      '-D', dataDir, '-U', 'postgres', '--pwfile', passwordFile,
      '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C',
    ]);
  } finally {
    rmSync(passwordFile, { force: true });
  }
  start();

  const sql = `
    CREATE ROLE proshikhon_owner LOGIN PASSWORD '${passwords.owner}' CREATEDB;
    CREATE ROLE proshikhon_app LOGIN PASSWORD '${passwords.app}' NOSUPERUSER NOBYPASSRLS;
    CREATE ROLE proshikhon_platform LOGIN PASSWORD '${passwords.platform}' NOSUPERUSER BYPASSRLS;
    CREATE DATABASE ${database} OWNER proshikhon_owner ENCODING 'UTF8';
  `;
  run('psql', ['-h', '127.0.0.1', '-p', port, '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    env: { ...process.env, PGPASSWORD: passwords.postgres },
  });

  const url = (user, password) => `postgresql://${user}:${password}@127.0.0.1:${port}/${database}?schema=public`;
  const current = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
  const mysql = current.match(/^DATABASE_URL=["']?(mysql:\/\/[^"'\r\n]*)/m)?.[1];
  setEnv({
    DATABASE_URL: url('proshikhon_app', passwords.app),
    MIGRATION_DATABASE_URL: url('proshikhon_owner', passwords.owner),
    PLATFORM_DATABASE_URL: url('proshikhon_platform', passwords.platform),
    PG_SUPERUSER_PASSWORD: passwords.postgres,
    ...(mysql ? { MYSQL_DATABASE_URL: mysql } : {}),
  });
  console.log(`Created database "${database}" on port ${port} and wrote the connection strings to .env`);
}

const command = process.argv[2] || 'status';
if (command === 'init') init();
else if (command === 'start') start();
else if (command === 'web') provisionWeb();
else if (command === 'stop') run('pg_ctl', ['stop', '-D', dataDir, '-m', 'fast'], { stdio: 'ignore' });
else console.log(running() ? `running on port ${port}` : 'not running');
