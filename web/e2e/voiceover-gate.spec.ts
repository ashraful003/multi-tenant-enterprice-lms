import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { signIn } from "./accounts";

/** §9 Voiceover gate proof: a 3-page PDF with 2 pages narrated is refused, naming page 3. */
test("a module cannot be published while a slide has no voiceover", async ({ page, context }) => {
  await signIn(context, "trainer", "trainer");
  await page.goto("/studio/training");
  await page.getByLabel("Course title").fill(`E2E fire safety ${Date.now().toString(36)}`);
  await page.getByRole("button", { name: "Create course" }).click();

  await page.getByLabel("Module title").fill("Basics");
  await page.getByRole("button", { name: "Add module" }).click();
  await expect(page.getByRole("heading", { name: "Module 1: Basics" })).toBeVisible();

  await page.getByLabel("Upload a video or document to Basics").setInputFiles(join(__dirname, "fixtures", "three-pages.pdf"));
  await page.getByRole("button", { name: "Add all 3 pages as a segment" }).click({ timeout: 90_000 });
  await page.getByRole("button", { name: "Save segments" }).click();
  await expect(page.getByRole("button", { name: "Segments saved" })).toBeVisible();

  const voice = page.getByRole("button", { name: "AI voice" });
  await voice.nth(0).click();
  await expect(page.getByText(/^Page 1 · narrated/)).toBeVisible();
  await voice.nth(1).click();
  await expect(page.getByText(/^Page 2 · narrated/)).toBeVisible();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Not published" })).toContainText("page(s) 3 ");

  await voice.nth(2).click();
  await expect(page.getByText(/^Page 3 · narrated/)).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published v1")).toBeVisible();
});
