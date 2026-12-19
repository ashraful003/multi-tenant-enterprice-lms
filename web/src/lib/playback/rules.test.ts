import assert from "node:assert/strict";
import { test } from "node:test";
import { isWatchLesson, lessonDurationSec, requiredSec } from "./rules.ts";

test("only video and audio are completed by watching", () => {
  assert.equal(isWatchLesson({ kind: "video" }), true);
  assert.equal(isWatchLesson({ kind: "audio" }), true);
  assert.equal(isWatchLesson({ kind: "reading" }), false);
});

test("lesson length and the 90% mark", () => {
  assert.equal(lessonDurationSec({ kind: "audio", minutes: 10 }), 600);
  assert.equal(lessonDurationSec({ kind: "video", minutes: 10 }), 126);
  assert.equal(lessonDurationSec({ kind: "video", minutes: 10, media: { fileId: "f", durationSec: 754 } }), 754);
  assert.equal(lessonDurationSec({ kind: "video", minutes: 10, media: { fileId: "f" } }), 600);
  assert.equal(requiredSec(600), 540);
  assert.equal(requiredSec(189), 171);
});
