import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./accounts";
import { api, upload } from "./course";

// Playwright's own Chromium cannot decode H.264, so the player is proved in Google Chrome
test.use({ channel: "chrome", viewport: { width: 1440, height: 1000 } });

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWQz9wAAAABJRU5ErkJggg==", "base64");

/** The quiz editor's card for one question (the innermost list item carrying that heading). */
const question = (page: Page, n: number) => page.locator("li").filter({ has: page.locator("b", { hasText: new RegExp(`^Question ${n}$`) }) }).last();

const watchToEnd = async (page: Page, until: string) => {
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 60_000 }).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByText(until).first()).toBeVisible({ timeout: 90_000 });
};

/** §9 "Written quiz certificate hold": the learner moves on, the certificate waits for the trainer. */
test("a written answer holds completion until the trainer marks it", async ({ browser, page }) => {
  // ---- the trainer builds two segments and a checkpoint quiz in the Training Studio -----------
  const trainerContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await signIn(trainerContext, "quizauthor", "trainer");
  const trainer = await trainerContext.newPage();
  const title = `E2E written ${Date.now().toString(36)}`;
  const course = await api(trainer.request, "POST", "trainer/courses", { title });
  const checkpoints = await api(trainer.request, "POST", `trainer/courses/${course.id}/modules`, { title: "Checkpoints" });
  const video = await upload(trainer.request, "clip-24s.mp4", "video/mp4");
  await api(trainer.request, "PUT", `trainer/modules/${checkpoints.id}/segments`, {
    segments: [
      { mediaAssetId: video.id, title: "Part A", startSec: 0, endSec: 12 },
      { mediaAssetId: video.id, title: "Part B", startSec: 12, endSec: 24 },
    ],
  });

  await trainer.goto(`/studio/training/${course.id}`);
  await trainer.getByRole("button", { name: "Add checkpoint quiz for segment 1" }).click();

  const first = question(trainer, 1);
  await first.getByLabel("Text of question 1").fill("Which extinguisher is for electrical fires?");
  await first.getByLabel("Text of option 1").fill("Water");
  await first.getByLabel("Text of option 2").fill("CO2");
  await first.getByLabel("Option 2 is correct").check();

  await trainer.getByRole("button", { name: "Add question" }).click();
  const second = question(trainer, 2);
  await second.getByLabel("Type of question 2").selectOption("fill_in_blank");
  await second.getByLabel("Text of question 2").fill("Raise the {{1}} first.");
  await second.getByLabel("Accepted answers for blank 1").fill("alarm");

  await trainer.getByRole("button", { name: "Add question" }).click();
  const third = question(trainer, 3);
  await third.getByLabel("Type of question 3").selectOption("matching_ordering");
  await third.getByLabel("Text of question 3").fill("Put the steps in order.");
  await third.getByRole("radio", { name: "Put steps in order" }).check();
  await third.getByLabel("Steps in the right order").fill("Alarm\nEvacuate\nAssemble");

  await trainer.getByRole("button", { name: "Add question" }).click();
  const fourth = question(trainer, 4);
  await fourth.getByLabel("Type of question 4").selectOption("written_descriptive");
  await fourth.getByLabel("Text of question 4").fill("Describe your evacuation route.");
  await fourth.getByLabel("Criterion 1", { exact: true }).fill("Route");
  await fourth.getByLabel("Points for criterion 1", { exact: true }).fill("4");
  await fourth.getByRole("checkbox", { name: "Allow a file" }).check();

  await trainer.getByRole("button", { name: "Save quiz" }).click();
  await expect(trainer.getByText("Quiz saved.")).toBeVisible();
  await expect(trainer.getByRole("button", { name: "Checkpoint quiz for segment 1: 4 question(s)" })).toBeVisible();
  await trainer.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(trainer.getByText("Published v1")).toBeVisible();

  // ---- the learner watches, takes the quiz and carries on --------------------------------------
  await signIn(page.context(), "quiztaker", "learner");
  await api(page.request, "POST", `learner/courses/${course.id}/enroll`, {});
  await page.goto(`/learn/training/${course.id}`);
  await expect(page.getByRole("button", { name: /Part B/ })).toBeDisabled();
  await watchToEnd(page, "Watched: quiz waiting");
  await page.getByRole("button", { name: "Open the quiz" }).click();
  await page.getByRole("button", { name: "Start quiz" }).click();

  await page.getByRole("radio", { name: "CO2" }).check();
  await page.getByLabel("Blank 1").fill("Alarm");
  // move the steps into order, whatever order they were dealt in
  for (const [step, position] of [["Alarm", 0], ["Evacuate", 1]] as const) {
    const rows = page.locator("ol > li").filter({ has: page.getByRole("button", { name: /^Move .+ up$/ }) });
    while (!(await rows.nth(position).innerText()).includes(step)) await page.getByRole("button", { name: `Move ${step} up` }).click();
  }
  await page.getByLabel(/^Written answer to question/).fill("I leave by the north stairs and wait at the car park.");
  await page.locator('input[type="file"]').setInputFiles({ name: "route.png", mimeType: "image/png", buffer: PIXEL });
  await expect(page.getByRole("link", { name: /attachment\.png/ })).toBeVisible();
  await page.getByRole("button", { name: "Hand in answers" }).click();
  await expect(page.getByText("Handed in: waiting for your trainer")).toBeVisible();
  await expect(page.getByText("You can carry on.", { exact: false })).toBeVisible();

  await page.getByRole("link", { name: "Back to the course" }).click();
  await page.locator("aside").getByRole("button", { name: /Part B/ }).click();
  await watchToEnd(page, "Segment complete.");

  // ---- everything is watched, and completion is held -------------------------------------------
  await expect(page.getByText("Awaiting grading")).toBeVisible();
  const held = await api(page.request, "GET", `learner/courses/${course.id}`);
  expect(held.enrollment.status).toBe("pending_grading");
  await expect(page.getByText("Completed", { exact: true })).toHaveCount(0);

  // ---- the trainer marks it from the grading queue ---------------------------------------------
  await trainer.goto("/studio/grading-queue");
  await trainer.getByRole("button", { name: new RegExp(`Test quiztaker.*${title}`, "s") }).click();
  await expect(trainer.getByRole("region", { name: "Answer" })).toContainText("north stairs");
  await expect(trainer.getByRole("button", { name: "Request revision" })).toBeDisabled();
  await trainer.getByRole("slider", { name: "Route" }).fill("4");
  await trainer.getByLabel("Feedback").fill("Clear route.");
  await trainer.getByRole("button", { name: "Pass", exact: true }).click();
  await expect(trainer.getByText("Marked: passed.")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
  await trainerContext.close();

  // ---- passing the rubric minted the certificate: PDF with a QR code, and a public check ---------
  await page.goto("/learn/training");
  const row = page.getByRole("listitem").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 30_000 });
  const pdfLink = row.getByRole("link", { name: "Download PDF" });
  const pdf = await page.request.get((await pdfLink.getAttribute("href"))!);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await row.getByRole("link", { name: "Verify link" }).click();
  await expect(page.getByTestId("verdict")).toHaveText("This certificate is valid");
  const number = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
  expect(number).toMatch(/^CERT-[A-Z0-9]+-\d{4}-\d{6}$/);

  // anyone can check it, signed in or not; and a made-up number finds nothing
  const stranger = await browser.newContext({ viewport: { width: 1000, height: 900 } });
  const open = await stranger.newPage();
  await open.goto(`/verify/${number}`);
  await expect(open.getByTestId("verdict")).toHaveText("This certificate is valid");
  await expect(open.getByText(title)).toBeVisible();
  await expect(open.getByText("Hash valid")).toBeVisible();
  await expect(open.getByText("signature valid")).toBeVisible();
  const badge = await open.request.get(`/verify/${number}/badge.json`);
  expect(badge.status()).toBe(200);
  expect((await badge.json()).type).toContain("OpenBadgeCredential");
  await open.goto("/verify/CERT-NOPE-2026-000001");
  await expect(open.getByRole("heading", { name: "No certificate found" })).toBeVisible();
  await stranger.close();
});
