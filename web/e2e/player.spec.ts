import { expect, test, type Browser, type Page } from "@playwright/test";
import { signIn } from "./accounts";
import { api, slideCourse, videoCourse } from "./course";

// Playwright's own Chromium cannot decode H.264, so the player is proved in Google Chrome
test.use({ channel: "chrome" });

async function openPlayer(browser: Browser, page: Page, label: string) {
  const trainer = await browser.newContext();
  await signIn(trainer, `author-${label}`, "trainer");
  const { courseId } = await videoCourse(trainer.request, `E2E ${label} ${Date.now().toString(36)}`);
  await trainer.close();
  await signIn(page.context(), label, "learner");
  await api(page.request, "POST", `learner/courses/${courseId}/enroll`, {});
  await page.goto(`/learn/training/${courseId}`);
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 60_000 }).toBeGreaterThan(1);
  return { courseId, video };
}

const at = (v: HTMLVideoElement) => v.currentTime;
const paused = (v: HTMLVideoElement) => v.paused;

/** §9 Anti-Skip proof: seeking, shortcuts, speed and forged reports cannot get ahead of watching. */
test("a learner cannot skip ahead or speed up", async ({ browser, page }) => {
  const { courseId, video } = await openPlayer(browser, page, "antiskip");
  await expect(video).toHaveJSProperty("controls", false);
  await expect(video).toHaveJSProperty("disablePictureInPicture", true);

  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => video.evaluate(at)).toBeGreaterThan(2);

  // DevTools: jump to the end, and set a fast speed
  await video.evaluate((v: HTMLVideoElement) => (v.currentTime = 11.5));
  await expect(page.getByText("You can skip ahead once you have watched this part.").first()).toBeVisible();
  expect(await video.evaluate(at)).toBeLessThan(8);
  await video.evaluate((v: HTMLVideoElement) => (v.playbackRate = 4));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1);

  // shortcuts and the progress bar
  for (const key of ["l", "l", "ArrowRight", "Shift+>"]) await page.keyboard.press(key);
  expect(await video.evaluate(at)).toBeLessThan(9);
  const bar = page.getByRole("slider", { name: "Playback position" });
  const box = (await bar.boundingBox())!;
  await bar.click({ position: { x: box.width - 4, y: box.height / 2 } });
  expect(await video.evaluate(at)).toBeLessThan(10);

  // a forged report straight to the server
  const { modules } = await api(page.request, "GET", `learner/courses/${courseId}`);
  const segmentId = modules[0].segments[0].id;
  const forged = await page.request.post(`/api/lms/learner/segments/${segmentId}/heartbeat`, {
    data: { playSessionId: "00000000-0000-4000-8000-000000000000", seq: 999, rangeStart: 0, rangeEnd: 12, playbackRate: 1, isTabVisible: true },
  });
  expect(forged.status()).toBe(409);

  // watched honestly to the end, it completes
  if (await video.evaluate(paused)) await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByText("Segment complete.")).toBeVisible({ timeout: 60_000 });
  // and only then is seeking free
  await video.evaluate((v: HTMLVideoElement) => (v.currentTime = 1));
  await video.evaluate((v: HTMLVideoElement) => (v.currentTime = 11));
  await expect.poll(() => video.evaluate(at)).toBeGreaterThan(10.5);
});

/** §9 Tab-Blur proof: playback pauses within 200 ms and asks before resuming. */
test("playback stops the moment the tab or window loses focus", async ({ browser, page }) => {
  const { video } = await openPlayer(browser, page, "tabblur");

  for (const leave of ["hidden", "blur"] as const) {
    const resume = page.getByRole("button", { name: "Resume" });
    if (leave === "hidden") await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect.poll(() => video.evaluate(paused)).toBe(false);

    const delay = await video.evaluate(
      (v: HTMLVideoElement, how) =>
        new Promise<number>((resolve) => {
          const started = performance.now();
          v.addEventListener("pause", () => resolve(performance.now() - started), { once: true });
          if (how === "blur") window.dispatchEvent(new Event("blur"));
          else {
            Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
            document.dispatchEvent(new Event("visibilitychange"));
            delete (document as { hidden?: boolean }).hidden;
          }
        }),
      leave,
    );
    expect(delay).toBeLessThan(200);
    await expect(page.getByRole("dialog", { name: "Paused: you left this tab" })).toBeVisible();
    await resume.click();
    await expect.poll(() => video.evaluate(paused)).toBe(false);
  }
});

/** §4.2 (1): a second player takes over; the first one is told and stops counting. */
test("only one player counts at a time", async ({ browser, page }) => {
  const { courseId, video } = await openPlayer(browser, page, "onetab");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => video.evaluate(at)).toBeGreaterThan(1);

  const { modules } = await api(page.request, "GET", `learner/courses/${courseId}`);
  await api(page.request, "POST", `learner/segments/${modules[0].segments[0].id}/session`, {});
  await expect(page.getByText("Your training is playing in another tab or device.")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Play here" }).click();
  await expect(page.locator("video")).toBeVisible();
});

/** §4.2 C: "Next slide" stays locked until the page has been heard and read to the end. */
test("narrated slides unlock one at a time", async ({ browser, page }) => {
  const trainer = await browser.newContext();
  await signIn(trainer, "author-slides", "trainer");
  const { courseId } = await slideCourse(trainer.request, `E2E slides ${Date.now().toString(36)}`);
  await trainer.close();
  await signIn(page.context(), "slides", "learner");
  await api(page.request, "POST", `learner/courses/${courseId}/enroll`, {});
  await page.goto(`/learn/training/${courseId}`);

  const next = page.getByRole("button", { name: "Next slide" });
  const transcript = page.getByRole("region", { name: /Transcript of page/ });
  for (let number = 1; number <= 3; number++) {
    await expect(page.getByAltText(`Page ${number}`)).toBeVisible();
    if (number < 3) await expect(next).toBeDisabled();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect.poll(() => page.locator("audio").evaluate((a: HTMLAudioElement) => a.ended), { timeout: 30_000 }).toBe(true);
    if (number === 1) {
      // heard in full, but the transcript has not been read to its end: still locked
      await expect(page.getByText("scroll to the end")).toBeVisible();
      await expect(next).toBeDisabled();
    }
    await transcript.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await transcript.scrollIntoViewIfNeeded();
    if (number < 3) {
      await expect(next).toBeEnabled();
      await next.click();
    }
  }
  await expect(page.getByText("Segment complete.")).toBeVisible();
});
