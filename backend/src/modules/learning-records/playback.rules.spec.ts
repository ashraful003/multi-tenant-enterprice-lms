import { Allowance, applyReport, requiredSec, restartAllowance } from './playback.rules';

const DURATION = 600;

/** A player that reports positions at given wall-clock moments. */
function player() {
  let watched = 0;
  let allowance: Allowance = restartAllowance(null, 0);
  let now = 0;
  return {
    wait(seconds: number) {
      now += seconds * 1000;
    },
    reopen() {
      allowance = restartAllowance(allowance, now);
    },
    report(position: number) {
      const result = applyReport(watched, allowance, position, DURATION, now);
      watched = result.watchedSec;
      allowance = result.allowance;
      return result;
    },
    get watched() {
      return watched;
    },
  };
}

describe('playback rules', () => {
  it('counts watching at normal speed in full', () => {
    const p = player();
    for (let at = 10; at <= DURATION; at += 10) {
      p.wait(10);
      expect(p.report(at).overclaimed).toBe(false);
    }
    expect(p.watched).toBe(DURATION);
  });

  it('cannot be beaten by rapid-fire reports', () => {
    const p = player();
    for (let i = 0; i < 720; i++) {
      p.wait(0.02);
      p.report(p.watched + 2.5);
    }
    expect(p.watched).toBeLessThanOrEqual(720 * 0.02 + 1.5);
  });

  it('does not credit a claim to have reached the end', () => {
    const p = player();
    p.wait(1);
    expect(p.report(DURATION).overclaimed).toBe(true);
    expect(p.watched).toBe(2.5);
  });

  it('does not hand out the slack again when the player is reopened', () => {
    const p = player();
    for (let i = 0; i < 100; i++) {
      p.reopen();
      p.report(DURATION);
    }
    expect(p.watched).toBe(1.5);
  });

  it('caps what a long wait can bank', () => {
    const p = player();
    p.wait(3600);
    p.report(DURATION);
    expect(p.watched).toBe(31.5);
  });

  it('adds nothing for rewinding or repeating a report', () => {
    const p = player();
    p.wait(20);
    p.report(20);
    p.wait(10);
    p.report(5);
    p.wait(10);
    p.report(20);
    expect(p.watched).toBe(20);
  });

  it('makes up reports lost to a short network drop', () => {
    const p = player();
    p.wait(25);
    expect(p.report(25).overclaimed).toBe(false);
    expect(p.watched).toBe(25);
  });

  it('ignores positions that are not numbers', () => {
    const p = player();
    p.wait(10);
    p.report(Number.NaN);
    p.report(-50);
    expect(p.watched).toBe(0);
  });

  it('requires 90% of the lesson, rounded up', () => {
    expect(requiredSec(600)).toBe(540);
    expect(requiredSec(25)).toBe(23);
  });
});
