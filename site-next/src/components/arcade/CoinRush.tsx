"use client";

import Image from "next/image";
import { useEffect, useRef, useReducer, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { Pause, Play, RotateCcw, Timer, Trophy } from "lucide-react";
import { duration, initialRound, play, swept, trail, trailCount, type Point } from "@/lib/coinRush";

function TimeBar({ elapsed }: { elapsed: number }) {
  // Remount on resume and let the compositor interpolate between clock ticks.
  const [offset] = useState(elapsed);
  return (
    <div className="rush-time">
      <div
        style={{
          animationDuration: duration + "ms",
          animationDelay: -offset + "ms",
          transform: "scaleX(" + (1 - elapsed / duration) + ")",
        }}
      />
    </div>
  );
}

export default function CoinRush({ best, setBest }: { best: number; setBest: (score: number) => void }) {
  const [round, dispatch] = useReducer(play, initialRound);
  const { phase, score, hits, wave, cleared, multiplier, elapsed } = round;
  const items = trail(round);
  const remaining = Math.ceil((duration - elapsed) / 1000);
  const playing = phase === "running";
  const finished = phase === "finished";
  const ready = phase === "ready";
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<(Point & { id: number }) | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const [previousBest, setPreviousBest] = useState(best);

  useEffect(() => {
    if (!playing) {
      drag.current = null;
      if (phase !== "ready") startButton.current?.focus({ preventScroll: true });
      return;
    }
    board.current?.focus({ preventScroll: true });
    function hide() {
      if (document.hidden) dispatch({ type: "pause", now: performance.now() });
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [playing, phase]);

  useEffect(() => {
    if (!playing) return;
    // Grabs already advance the clock. Wake only when a second or trail expires.
    const delay = Math.min(1000 - (elapsed % 1000), round.waveEnd - elapsed, duration - elapsed);
    const timer = window.setTimeout(
      () => dispatch({ type: "tick", now: performance.now() }),
      Math.max(1, Math.ceil(round.last + delay - performance.now())),
    );
    return () => window.clearTimeout(timer);
  }, [playing, elapsed, round.last, round.waveEnd]);

  useEffect(() => {
    if (finished && score > best) setBest(score);
  }, [finished, score, best, setBest]);

  function grab(now: number, cells: number[]) {
    if (cells.length) dispatch({ type: "grab", cells, wave, now });
  }
  function swipe(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || !playing) return;
    const arena = e.currentTarget;
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      arena.setPointerCapture(e.pointerId);
      drag.current = null;
    } else if (drag.current?.id !== e.pointerId) return;
    const box = arena.getBoundingClientRect();
    const point = { x: e.clientX - box.left, y: e.clientY - box.top, id: e.pointerId };
    const from = drag.current ?? point;
    drag.current = point;
    const radius = Math.min(46, Math.min(box.width, box.height) * 0.122);
    grab(
      e.timeStamp,
      items.flatMap(({ x, y }, i) =>
        !hits.includes(i) &&
        swept(from, point, { x: (x * box.width) / 100, y: (y * box.height) / 100 }, radius)
          ? [i]
          : [],
      ),
    );
  }
  function start() {
    if (phase === "paused") dispatch({ type: "resume", now: performance.now() });
    else {
      setPreviousBest(best);
      dispatch({ type: "start", seed: Math.floor(Math.random() * trailCount), now: performance.now() });
    }
  }
  const next = items.findIndex((_, i) => !hits.includes(i));
  return (
    <div className="rush">
      {playing ? (
        <>
          <h2 id="popup-title" className="sr">
            Coin Rush
          </h2>
          <div className="rush-hud">
            <button
              className="round"
              onClick={() => dispatch({ type: "pause", now: performance.now() })}
              aria-label="Pause game"
            >
              <Pause size={20} fill="currentColor" />
            </button>
            <div>
              <span className="coin" />
              <b>{score}</b>
            </div>
            <div className={remaining <= 5 ? "hurry" : ""}>
              <Timer size={21} />
              {remaining}s
            </div>
          </div>
          <TimeBar elapsed={elapsed} />
          <div className="rush-status">
            <span>Trail {wave + 1}</span>
            <strong key={wave}>
              {next === -1 ? "Perfect!" : multiplier > 1 ? "×" + multiplier + " combo" : "Swipe or tap"}
            </strong>
            <span>
              {hits.length} / {items.length}
            </span>
          </div>
          <div
            className="board"
            ref={board}
            tabIndex={0}
            role="group"
            aria-label="Swipe or tap coins. Press Space to collect the next coin."
            onPointerDown={swipe}
            onPointerMove={swipe}
            onPointerUp={swipe}
            onLostPointerCapture={(e) => {
              if (drag.current?.id === e.pointerId) drag.current = null;
            }}
            onKeyDown={(e) => {
              if (e.currentTarget === e.target && (e.key === " " || e.key === "Enter")) {
                e.preventDefault();
                if (!e.repeat && next !== -1) grab(e.timeStamp, [next]);
              }
            }}
          >
            <svg aria-hidden="true" className="rush-trail" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline
                points={items.map((p) => p.x + "," + p.y).join(" ")}
                fill="none"
                stroke="#fff3a4"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeDasharray="1 3"
              />
            </svg>
            {items.map(({ x, y, gem }, i) => {
              const taken = hits.includes(i);
              return (
                <button
                  key={wave + "-" + i}
                  type="button"
                  tabIndex={-1}
                  className={"rush-target" + (taken ? " collected" : "")}
                  style={{ left: x + "%", top: y + "%" }}
                  aria-label={gem ? "Collect gem" : "Grab coin"}
                  disabled={taken}
                  onClick={(e) => {
                    if (e.detail === 0) grab(e.timeStamp, [i]);
                  }}
                >
                  {taken ? (
                    <span className="rush-points">+{multiplier * (gem ? 5 : 1)}</span>
                  ) : (
                    <span className={gem ? "rush-gem" : "coin"} />
                  )}
                </button>
              );
            })}
          </div>
          <div className="rush-hint">
            <span className="rush-gem" /> Gems score 5× a coin
          </div>
        </>
      ) : (
        <div className="rush-summary">
          <div className="pug-stage" aria-hidden="true">
            <div className="rush-rays" />
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} style={{ "--i": i } as CSSProperties} />
            ))}
            <Image src="/arcade/pug.webp" alt="" width={780} height={520} unoptimized loading="eager" />
          </div>
          <div className="rush-card">
            <div className="rush-ribbon">
              <Trophy size={17} />
              {ready
                ? "Quest complete!"
                : finished
                  ? score > previousBest
                    ? "New best!"
                    : "Time’s up!"
                  : "Game paused"}
            </div>
            <h2 id="popup-title" className="display">
              {ready ? (
                <>
                  Coin <span>Rush</span>
                </>
              ) : (
                <>
                  {score} <span>{score === 1 ? "point" : "points"}</span>
                </>
              )}
            </h2>
            {ready ? (
              <p>
                Tap or swipe through coins in <b>20 seconds</b>. Clear whole trails to earn up to{" "}
                <b>3× points</b>.
              </p>
            ) : finished ? (
              <p>
                {cleared} {cleared === 1 ? "trail" : "trails"} cleared · Best score{" "}
                <b>{Math.max(best, score)}</b>
              </p>
            ) : (
              <p>
                {remaining} seconds left · <b>×{multiplier} combo</b>
              </p>
            )}
            <button className="btn" ref={startButton} onClick={start}>
              {finished ? <RotateCcw size={20} /> : <Play size={19} fill="currentColor" />}
              {ready ? "Play Coin Rush" : finished ? "Play again" : "Resume"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
