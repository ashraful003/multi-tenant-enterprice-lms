import { defineConfig } from "@playwright/test";

/**
 * End-to-end proofs. They run against the development servers, so start the database, the API
 * (backend: npm run start:dev) and the web app (npm run dev) first.
 */
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  globalTeardown: "./e2e/teardown.ts",
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3000", trace: "retain-on-failure" },
});
