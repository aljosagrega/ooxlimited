"use client";

import { preload } from "react-dom";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Gamepad2 } from "lucide-react";
import Dialog from "./Dialog";
import Artwork from "./Artwork";
import CoinRush from "./CoinRush";

export default function Hero({ welcome, quest }: { welcome: string; quest: string }) {
  const [found, setFound] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [best, setBest] = useState(0);
  const complete = found.length === 3;
  return (
    <section className="hero" aria-label="Welcome to OOX Limited">
      <div className="landscape">
        <Artwork src="/arcade/islands.webp" alt="" mobile fill fetchPriority="high" loading="eager" />
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            className={"coin find find-" + i}
            aria-label={"Collect coin " + (i + 1)}
            disabled={found.includes(i)}
            onClick={() => {
              if (!found.length) {
                preload("/arcade/pug.webp", { as: "image" });
                preload("/arcade/rush.webp", { as: "image" });
              }
              setFound([...found, i]);
              if (found.length === 2) setOpen(true);
            }}
          >
            <span>+1</span>
          </button>
        ))}
        <button
          className="counter"
          aria-label={complete ? "Play coin rush" : "How to collect coins"}
          onClick={() => setOpen(true)}
        >
          <span className="coin" />{" "}
          <span aria-live="polite">{complete ? "Play bonus!" : found.length + " / 3"}</span>
        </button>
      </div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <h1 className="display">
            <span className="start">
              Welcome to
              <svg className="rays" viewBox="0 0 64 60" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M4 31 11 2Q13-2 17 1L24 6Q26 8 23 11L9 33ZM19 38 44 11Q47 8 51 12L57 21Q58 24 54 25L22 43ZM27 49 59 40Q62 39 62 43L63 52Q63 56 59 55L27 54Z"
                />
              </svg>
            </span>{" "}
            <span className="gold">our world!</span>
          </h1>
          <p>
            {welcome} <strong>{complete ? "Quest complete! Coin Rush unlocked." : quest}</strong>
          </p>
          <div className="actions">
            <a className="btn" href="#games">
              <Gamepad2 size={26} /> Explore games
            </a>
            <Link className="plain" href="/services/">
              Our services <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </div>
      {open && (
        <Dialog className={complete ? "rush-popup" : ""} close={() => setOpen(false)}>
          {complete ? (
            <CoinRush best={best} setBest={setBest} />
          ) : (
            <div className="challenge">
              <span className="coin" />
              <h2 id="popup-title">Coin hunt</h2>
              <p>
                Tap the three gold coins around the characters to unlock a bonus game. You’ve found{" "}
                {found.length} of 3.
              </p>
              <button className="btn" onClick={() => setOpen(false)}>
                Keep looking
              </button>
            </div>
          )}
        </Dialog>
      )}
    </section>
  );
}
