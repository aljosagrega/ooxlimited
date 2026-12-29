import { test } from "node:test";
import assert from "node:assert/strict";
import { play, initialRound, trail, swept, duration } from "./coinRush";
const started = play(initialRound, { type: "start", seed: 0, now: 0 });

test("swiping between frames collects intermediate coins without double counting", () => {
  assert.ok(swept({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 60, y: 60 }, 4));
  assert.equal(swept({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 80, y: 15 }, 8), false);
  const first = play(started, { type: "grab", cells: [0, 0, 1], wave: 0, now: 70 });
  assert.equal(play(first, { type: "grab", cells: [0, 1], wave: 0, now: 150 }).score, 2);
});
test("full trails boost scoring, gems count fivefold and missed trails reset the multiplier", () => {
  let r = started;
  for (let i = 0; i < 4; i++) {
    const all = trail(r);
    const before = r.score;
    const expected = all.reduce((sum, p) => sum + (p.gem ? 5 : 1), 0) * Math.min(i + 1, 3);
    r = play(r, { type: "grab", cells: all.map((_, i) => i), wave: r.wave, now: r.last + 100 });
    assert.equal(r.score - before, expected);
    r = play(r, { type: "tick", now: r.last + 380 });
  }
  assert.equal(r.cleared, 4);
  assert.equal(r.multiplier, 3);
  assert.equal(play(r, { type: "tick", now: r.waveEnd + 1 }).multiplier, 1);
});
test("pausing freezes the clock and late taps never change a finished round", () => {
  const paused = play(started, { type: "pause", now: 1000 });
  const resumed = play(paused, { type: "resume", now: 95000 });
  assert.equal(resumed.elapsed, 1000);
  const ended = play(resumed, { type: "grab", cells: [0], now: 95000 + duration - 1000, wave: 0 });
  assert.equal(ended.phase, "finished");
  assert.equal(ended.score, 0);
  assert.equal(play(ended, { type: "grab", cells: [1], now: 140000, wave: 0 }), ended);
});
