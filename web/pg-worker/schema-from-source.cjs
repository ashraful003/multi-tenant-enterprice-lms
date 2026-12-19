// The website creates its own tables when it starts (src/lib/server/db.ts and platformStore.ts). The scripts that
// work outside the website (the SQL check, the SQLite import) need the same tables, so they read them from the
// source instead of keeping a second copy that could drift.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { translateScript } = require('./translate.cjs');

function* sourceFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) yield full;
  }
}

/** PostgreSQL statements that build the website's tables, in the order the website runs them. */
function schemaStatements(webRoot) {
  const server = path.join(webRoot, 'src', 'lib', 'server');
  const dbFile = path.join(server, 'db.ts');
  const files = [dbFile, ...[...sourceFiles(path.join(webRoot, 'src'))].filter((f) => f !== dbFile)];
  const statements = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const blocks = [...text.matchAll(/\.exec\(\s*`([\s\S]*?)`\s*\)/g), ...text.matchAll(/\.exec\(\s*"(CREATE TABLE[^"]*)"\s*\)/g)]
      .map((m) => m[1])
      .filter((sql) => /CREATE TABLE/i.test(sql));
    for (const sql of blocks) statements.push(translateScript(sql));
    if (file === dbFile) {
      for (const m of text.matchAll(/addColumnIfMissing\(\s*db,\s*"(\w+)",\s*"(\w+)",\s*"([^"]+)"\s*\)/g)) {
        statements.push(translateScript(`ALTER TABLE ${m[1]} ADD COLUMN IF NOT EXISTS ${m[2]} ${m[3]}`));
      }
    }
  }
  return statements;
}

/** The function the website's SQL calls as datetime('now'): 'YYYY-MM-DD HH:MM:SS' in UTC, as text. */
const DATETIME_FUNCTION = `CREATE OR REPLACE FUNCTION datetime(text) RETURNS text LANGUAGE sql STABLE AS
  $$ SELECT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') $$`;

module.exports = { schemaStatements, sourceFiles, DATETIME_FUNCTION };
