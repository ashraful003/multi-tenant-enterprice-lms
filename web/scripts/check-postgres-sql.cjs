// Checks every SQL statement in the website's data layer against PostgreSQL, without running the website.
//
//   node scripts/check-postgres-sql.cjs        (from web/, with WEB_DATABASE_URL in .env.local)
//
// It builds the website's tables in a throw-away schema (the CREATE / ALTER statements of src/lib/server/db.ts),
// then runs every literal statement passed to .prepare(...) or .exec(...) in src/ through the same translation
// the website uses and asks PostgreSQL to PREPARE it. PREPARE parses and plans the statement (so unknown columns,
// wrong grouping, parameters whose type cannot be worked out, bad syntax all show up) but changes nothing.
// Statements built from pieces at run time (template strings with ${...}) are listed so they can be read by hand.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { translate } = require('../pg-worker/translate.cjs');
const { schemaStatements, sourceFiles, DATETIME_FUNCTION } = require('../pg-worker/schema-from-source.cjs');

const root = path.resolve(__dirname, '..');
const env = fs.readFileSync(path.join(root, '.env.local'), 'utf8');
const url = process.env.WEB_DATABASE_URL || env.match(/^WEB_DATABASE_URL=(.+)$/m)?.[1]?.trim();
if (!url) throw new Error('WEB_DATABASE_URL is not set');
const schema = `web_check_${Date.now().toString(36)}`;

/** String and template literals passed straight to .prepare( / .exec( */
function statements(file) {
  const text = fs.readFileSync(file, 'utf8');
  const found = [];
  const re = /\.(prepare|exec)\(\s*(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
  let m;
  while ((m = re.exec(text))) {
    const quote = m[2][0];
    let sql = m[2].slice(1, -1);
    const line = text.slice(0, m.index).split('\n').length;
    const dynamic = quote === '`' && sql.includes('${');
    if (quote !== '`') sql = sql.replace(/\\(["'])/g, '$1');
    found.push({ method: m[1], sql, line, dynamic, file: path.relative(root, file) });
  }
  return found;
}

(async () => {
  const client = new Client({ connectionString: url, options: `-c search_path=${schema}` });
  await client.connect();
  await client.query(`CREATE SCHEMA ${schema}`);
  await client.query(DATETIME_FUNCTION);
  const failures = [];
  const dynamic = [];
  let checked = 0;
  try {
    const all = [...sourceFiles(path.join(root, 'src'))].flatMap(statements);

    // 1. the tables, read from the website's own source
    for (const sql of schemaStatements(root)) await client.query(sql);

    const keys = (await client.query(`
      SELECT tc.table_name t, kcu.column_name c FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = current_schema() ORDER BY 1, kcu.ordinal_position`)).rows;
    const identities = (await client.query(`SELECT table_name t FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'id' AND is_identity = 'YES'`)).rows;
    const catalog = {
      primaryKey: (table) => keys.filter((k) => k.t === table).map((k) => k.c),
      identity: (table) => identities.some((i) => i.t === table),
    };

    // 2. every literal statement
    let n = 0;
    for (const s of all) {
      if (s.dynamic) {
        dynamic.push(s);
        continue;
      }
      if (/^\s*(BEGIN|COMMIT|ROLLBACK|CREATE|ALTER|PRAGMA)\b/i.test(s.sql)) continue; // run above / by the website itself
      let text;
      try {
        ({ text } = translate(s.sql, catalog));
      } catch (error) {
        failures.push({ ...s, error: error.message });
        continue;
      }
      if (!text) continue;
      try {
        await client.query(`PREPARE c${++n} AS ${text}`);
        await client.query(`DEALLOCATE c${n}`);
        checked++;
      } catch (error) {
        failures.push({ ...s, translated: text.replace(/\s+/g, ' ').slice(0, 220), error: error.message });
      }
    }
  } finally {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await client.end();
  }

  console.log(`${checked} statements prepared on PostgreSQL`);
  for (const f of failures) console.log(`\nFAIL ${f.file}:${f.line}\n  ${f.error}\n  ${f.translated || f.sql.replace(/\s+/g, ' ').slice(0, 220)}`);
  console.log(`\n${dynamic.length} statements are built at run time (read these by hand):`);
  for (const d of dynamic) console.log(`  ${d.file}:${d.line}  ${d.sql.replace(/\s+/g, ' ').slice(0, 150)}`);
  process.exit(failures.length ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
