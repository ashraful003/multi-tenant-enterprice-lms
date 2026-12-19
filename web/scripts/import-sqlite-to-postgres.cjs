// Copies the website's old SQLite file (data/proshikhon.db) into PostgreSQL, once.
//
//   node scripts/import-sqlite-to-postgres.cjs [--sqlite path] [--again]
//
// Needs WEB_DATABASE_URL (web/.env.local; `npm run db:local -- web` in backend/ creates it). It builds the tables
// if they are missing, empties them, copies every row inside ONE transaction (all or nothing), sets the id
// counters, and checks the row counts. The SQLite file is only read, never changed: it stays as the backup.
// A marker row in app_migrations stops a second run from wiping live data; --again overrides it.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { schemaStatements, DATETIME_FUNCTION } = require('../pg-worker/schema-from-source.cjs');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const again = args.includes('--again');
const sqlitePath = args.includes('--sqlite') ? args[args.indexOf('--sqlite') + 1] : path.join(root, 'data', 'proshikhon.db');
const envFile = path.join(root, '.env.local');
const url = process.env.WEB_DATABASE_URL || (fs.existsSync(envFile) && fs.readFileSync(envFile, 'utf8').match(/^WEB_DATABASE_URL=(.+)$/m)?.[1]?.trim());
const schema = process.env.WEB_DB_SCHEMA || 'web';
const MARKER = 'imported-from-sqlite';
if (!url) throw new Error('WEB_DATABASE_URL is not set (run `npm run db:local -- web` in backend/)');
if (!fs.existsSync(sqlitePath)) throw new Error(`No SQLite file at ${sqlitePath}`);
if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Invalid WEB_DB_SCHEMA "${schema}"`);

const quote = (name) => `"${name.replace(/"/g, '""')}"`;
const toPg = (value) => (typeof value === 'bigint' ? value.toString() : value instanceof Uint8Array ? Buffer.from(value) : value);

(async () => {
  const { DatabaseSync } = require('node:sqlite');
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const sqliteTables = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all()
    .map((r) => r.name);

  const pg = new Client({ connectionString: url, options: `-c search_path=${schema}` });
  await pg.connect();
  try {
    await pg.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
    await pg.query(DATETIME_FUNCTION);
    for (const sql of schemaStatements(root)) await pg.query(sql);

    const pgColumns = new Map();
    for (const { table_name: t, column_name: c } of (await pg.query(
      `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = current_schema() ORDER BY table_name, ordinal_position`,
    )).rows) pgColumns.set(t, [...(pgColumns.get(t) || []), c]);

    // tables from older versions of the website that no code uses any more may stay behind in the SQLite file
    const orphans = sqliteTables.filter((t) => !pgColumns.has(t));
    const withRows = orphans.filter((t) => sqlite.prepare(`SELECT COUNT(*) AS c FROM ${quote(t)}`).get().c > 0);
    if (withRows.length) throw new Error(`These SQLite tables hold rows but have no PostgreSQL table: ${withRows.join(', ')}`);
    if (orphans.length) console.log(`Skipping empty tables the website no longer uses: ${orphans.join(', ')}`);

    const marked = (await pg.query(`SELECT 1 FROM app_migrations WHERE name = $1`, [MARKER])).rowCount;
    if (marked && !again) {
      console.log('Already imported (marker row in app_migrations). Use --again to wipe the web schema and copy again.');
      return;
    }

    // users first: the profile tables point at users(email)
    const known = sqliteTables.filter((t) => pgColumns.has(t));
    const ordered = ['users', ...known.filter((t) => t !== 'users')].filter((t) => known.includes(t));
    const report = [];
    await pg.query('BEGIN');
    try {
      await pg.query(`TRUNCATE ${[...pgColumns.keys()].map(quote).join(', ')} RESTART IDENTITY CASCADE`);
      for (const table of ordered) {
        const sqliteColumns = sqlite.prepare(`PRAGMA table_info(${quote(table)})`).all().map((c) => c.name);
        const columns = sqliteColumns.filter((c) => pgColumns.get(table).includes(c));
        const dropped = sqliteColumns.filter((c) => !columns.includes(c));
        if (dropped.length) throw new Error(`${table}: SQLite columns without a PostgreSQL column: ${dropped.join(', ')}`);
        const rows = sqlite.prepare(`SELECT ${columns.map(quote).join(', ')} FROM ${quote(table)}`).all();
        const batch = Math.max(1, Math.floor(30000 / Math.max(1, columns.length)));
        for (let i = 0; i < rows.length; i += batch) {
          const chunk = rows.slice(i, i + batch);
          const values = [];
          const tuples = chunk.map((row, r) => `(${columns.map((c, k) => (values.push(toPg(row[c])), `$${r * columns.length + k + 1}`)).join(', ')})`);
          try {
            await pg.query(`INSERT INTO ${quote(table)} (${columns.map(quote).join(', ')}) VALUES ${tuples.join(', ')}`, values);
          } catch (error) {
            throw new Error(`${table}: ${error.message}`);
          }
        }
        report.push({ table, sqlite: rows.length });
      }
      // the id counters continue after the copied ids
      for (const { t } of (await pg.query(`SELECT table_name t FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'id' AND is_identity = 'YES'`)).rows) {
        await pg.query(`SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${quote(t)}), 0) + 1, false)`, [t]);
      }
      await pg.query(`INSERT INTO app_migrations (name) VALUES ($1) ON CONFLICT DO NOTHING`, [MARKER]);
      await pg.query('COMMIT');
    } catch (error) {
      await pg.query('ROLLBACK');
      throw error;
    }

    let bad = 0;
    for (const r of report) {
      const { c } = (await pg.query(`SELECT COUNT(*)::int AS c FROM ${quote(r.table)}`)).rows[0];
      const expected = r.sqlite + (r.table === 'app_migrations' ? 1 : 0); // + the marker row
      if (c !== expected) bad++;
      if (r.sqlite || c) console.log(`${r.table.padEnd(34)} sqlite ${String(r.sqlite).padStart(5)}   postgres ${String(c).padStart(5)}${c === expected ? '' : '   <-- DIFFERENT'}`);
    }
    console.log(bad ? `\n${bad} table(s) differ: the copy is NOT complete.` : `\nCopied ${report.reduce((n, r) => n + r.sqlite, 0)} rows from ${sqliteTables.length} tables; every row count matches.`);
    process.exitCode = bad ? 1 : 0;
  } finally {
    await pg.end();
    sqlite.close();
  }
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
