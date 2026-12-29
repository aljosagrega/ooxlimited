// Each trail is a sequence of cell numbers in a four-by-four arena.
const paths = [
  [8, 5, 6, 11],
  [1, 5, 9, 10, 11],
  [4, 9, 14, 11],
  [12, 8, 5, 2, 3],
  [0, 5, 10, 15],
  [8, 4, 1, 6, 10, 14],
  [0, 1, 6, 9, 14, 15],
  [2, 7, 10, 9, 4],
  [4, 5, 6, 10, 14],
  [3, 6, 5, 8, 13, 14],
  [1, 6, 11, 14, 13, 8],
  [12, 9, 6, 7, 11],
];

export const trailCount = paths.length;
export const duration = 20000;
export const initialRound = {
  phase: "ready" as "ready" | "running" | "paused" | "finished",
  score: 0,
  cleared: 0,
  multiplier: 1,
  wave: 0,
  hits: [] as number[],
  elapsed: 0,
  last: 0,
  waveEnd: 3500,
  seed: 0,
};

type Round = typeof initialRound;
type Action =
  | { type: "start"; seed: number; now: number }
  | { type: "tick" | "pause" | "resume"; now: number }
  | { type: "grab"; cells: number[]; wave: number; now: number };

export function trail(round: Round) {
  const index = (round.seed + round.wave) % paths.length;
  const cells = paths[index];
  return cells.map((cell, i) => ({
    x: (cell % 4) * 25 + 12.5,
    y: Math.floor(cell / 4) * 25 + 12.5,
    gem: i === cells.length - 1 && (round.wave % 2 === 1 || round.wave >= 6),
  }));
}

function advance(round: Round, now: number): Round {
  const elapsed = round.elapsed + Math.max(0, now - round.last);
  if (elapsed >= duration) return { ...round, phase: "finished", elapsed: duration };
  const next = { ...round, elapsed, last: Math.max(round.last, now) };
  if (elapsed < round.waveEnd) return next;
  const complete = round.hits.length === trail(round).length;
  return {
    ...next,
    wave: round.wave + 1,
    hits: [],
    multiplier: complete ? Math.min(3, round.multiplier + 1) : 1,
    waveEnd: elapsed + Math.max(2150, 3500 - 140 * round.wave),
  };
}

export function play(round: Round, action: Action): Round {
  if (action.type === "start")
    return { ...initialRound, phase: "running", seed: action.seed, last: action.now };
  if (action.type === "resume" && round.phase === "paused")
    return { ...round, phase: "running", last: action.now };
  if (round.phase !== "running") return round;
  const next = advance(round, action.now);
  if (next.phase === "finished") return next;
  if (action.type === "pause") return { ...next, phase: "paused" };
  if (action.type !== "grab" || action.wave !== next.wave) return next;
  const points = trail(next);
  const added = [...new Set(action.cells)].filter((i) => points[i] && !next.hits.includes(i));
  if (!added.length) return next;
  const hits = [...next.hits, ...added];
  const clear = hits.length === points.length;
  const score = added.reduce((n, i) => n + (points[i].gem ? 5 : 1) * next.multiplier, next.score);
  return {
    ...next,
    hits,
    score,
    cleared: next.cleared + Number(clear),
    waveEnd: clear ? next.elapsed + 360 : next.waveEnd,
  };
}

// Test the entire finger path between events, even on low-refresh-rate phones.
export type Point = { x: number; y: number };
export function swept(from: Point, to: Point, target: Point, radius: number) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  const t = length
    ? Math.max(0, Math.min(1, ((target.x - from.x) * dx + (target.y - from.y) * dy) / length))
    : 0;
  return Math.hypot(from.x + dx * t - target.x, from.y + dy * t - target.y) <= radius;
}
