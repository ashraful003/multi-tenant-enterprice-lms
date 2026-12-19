import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext } from "@playwright/test";
import { Client } from "pg";

/** Development only: throwaway accounts, made through sign-up and then given a staff role. */
export const TEST_EMAIL_LIKE = "antiskip-test-%@example.com";

/** The website's own PostgreSQL schema (WEB_DATABASE_URL, from the environment or web/.env.local). */
async function withWebDb<T>(work: (db: Client, schema: string) => Promise<T>): Promise<T> {
  let url = process.env.WEB_DATABASE_URL;
  if (!url) {
    const file = join(__dirname, "..", ".env.local");
    url = existsSync(file) ? readFileSync(file, "utf8").match(/^WEB_DATABASE_URL=(.+)$/m)?.[1]?.trim() : undefined;
  }
  if (!url) throw new Error("WEB_DATABASE_URL is not set: run `npm run db:local -- web` in backend/");
  const schema = process.env.WEB_DB_SCHEMA || "web";
  const db = new Client({ connectionString: url, options: `-c search_path=${schema}` });
  await db.connect();
  try {
    return await work(db, schema);
  } finally {
    await db.end();
  }
}

export async function signIn(context: BrowserContext, label: string, role: "learner" | "trainer" | "org_admin", tenant = "Acme Corp") {
  const email = `antiskip-test-${label}-${Date.now().toString(36)}@example.com`;
  const password = `Aa1!${randomBytes(12).toString("base64url")}`;
  // sign-up and sign-in are only accepted from the site itself
  const headers = { origin: new URL(process.env.E2E_BASE_URL || "http://localhost:3000").origin };
  const created = await context.request.post("/api/auth", { headers, data: { action: "register", fullName: `Test ${label}`, email, password, phone: "" } });
  if (!created.ok()) throw new Error(`sign-up failed: ${await created.text()}`);
  await withWebDb((db) => db.query("UPDATE users SET role = $1, tenant = $2 WHERE email = $3", [role, tenant, email]));
  const signedIn = await context.request.post("/api/auth", { headers, data: { action: "login", email, password } });
  if (!signedIn.ok()) throw new Error(`sign-in failed: ${await signedIn.text()}`);
  return email;
}

export async function removeWebTestRows() {
  await withWebDb(async (db, schema) => {
    const columns = await db.query<{ table_name: string; column_name: string }>(
      "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = $1 AND column_name IN ('email', 'user_email')",
      [schema],
    );
    for (const { table_name, column_name } of columns.rows) {
      await db.query(`DELETE FROM "${table_name}" WHERE "${column_name}" LIKE $1`, [TEST_EMAIL_LIKE]);
    }
  });
}
