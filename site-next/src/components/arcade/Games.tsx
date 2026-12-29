"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Dice5, Grid2X2, Search, X } from "lucide-react";
import Image from "next/image";
import games from "@/data/games.json";
import Artwork from "./Artwork";
import Dialog from "./Dialog";

type Game = (typeof games)[number];
const categories = ["All", ...new Set(games.map((g) => g.category))];

function PlayLink({ game }: { game: Game }) {
  return (
    <a
      href={game.url}
      className="play-link"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Open " + game.title + " on Google Play"}
    >
      <svg viewBox="0 0 22 24" width="15" height="16" aria-hidden="true">
        <path d="M1 1 12 12 1 23Q0 23 0 21V3Q0 1 1 1" fill="#43c9ff" />
        <path d="M1 1Q2 0 4 1L16 8 12 12Z" fill="#42e588" />
        <path d="M1 23Q2 24 4 23L16 16 12 12Z" fill="#ff506a" />
        <path d="m12 12 4-4 5 3q2 1 0 2l-5 3z" fill="#ffcc3b" />
      </svg>
      Google Play <ArrowUpRight size={14} />
    </a>
  );
}

export default function Games() {
  const list = useRef<HTMLUListElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const filtered = games.filter(
    (g) =>
      (category === "All" || g.category === category) &&
      g.title.toLowerCase().includes(query.toLowerCase().trim()),
  );
  function slide(direction: number) {
    const row = list.current!;
    const end = row.scrollWidth - row.clientWidth;
    const near = direction > 0 ? row.scrollLeft >= end - 2 : row.scrollLeft <= 2;
    row.scrollTo({
      left: near ? (direction > 0 ? 0 : end) : row.scrollLeft + direction * row.clientWidth * 0.93,
    });
  }
  function toggle() {
    setExpanded(!expanded);
    setCategory("All");
    setQuery("");
    heading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <section className="wrap library" id="games" aria-labelledby="games-heading">
      <div className="section-head">
        <h2 id="games-heading" className="display" ref={heading}>
          Our games
        </h2>
        <div className="shelf-actions">
          <button className="plain" onClick={toggle} aria-expanded={expanded} aria-controls="collection">
            {expanded ? (
              <>
                <X size={19} /> Show less
              </>
            ) : (
              <>
                <Grid2X2 size={18} />
                View all {games.length}
              </>
            )}
          </button>
          {!expanded && (
            <>
              <button className="round" onClick={() => slide(-1)} aria-label="Previous games">
                <ChevronLeft />
              </button>
              <button className="round" onClick={() => slide(1)} aria-label="Next games">
                <ChevronRight />
              </button>
            </>
          )}
        </div>
      </div>
      {expanded && (
        <div className="filters">
          <label className="search">
            <Search size={19} />
            <input
              type="search"
              placeholder="Search games"
              aria-label="Search games"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="genres">
            {categories.map((c) => (
              <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
          <button
            className="plain"
            disabled={!filtered.length}
            onClick={() => setGame(filtered[Math.floor(Math.random() * filtered.length)])}
          >
            <Dice5 /> Surprise me
          </button>
          <span className="sr" role="status">
            {filtered.length} results
          </span>
        </div>
      )}
      <ul id="collection" className={expanded ? "cards expanded" : "cards"} ref={list}>
        {filtered.map((item, i) => (
          <li key={item.id} id={"game-" + item.id}>
            <button aria-haspopup="dialog" onClick={() => setGame(item)}>
              <Artwork
                fetchPriority="low"
                src={"/arcade/games/" + item.id + ".webp"}
                width="384"
                height="384"
                loading={i < 7 ? "eager" : "lazy"}
                alt=""
              />
              <span>{item.title}</span>
            </button>
            <PlayLink game={item} />
          </li>
        ))}
      </ul>
      {!filtered.length && (
        <p className="empty">
          No matches.{" "}
          <button
            className="plain"
            onClick={() => {
              setCategory("All");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
      {expanded && filtered.length > 6 && (
        <button className="plain collapse" onClick={toggle}>
          Show less ↑
        </button>
      )}
      {game && (
        <Dialog close={() => setGame(null)}>
          <figure className="preview">
            <Image
              unoptimized
              loading="eager"
              src={"/arcade/games/" + game.id + "-screen.webp"}
              width={game.width}
              height={game.height}
              alt={game.title + " screenshot"}
            />
          </figure>
          <div className="preview-info">
            <h3 id="popup-title">{game.title}</h3>
            <p>{game.description}</p>
            <PlayLink game={game} />
          </div>
        </Dialog>
      )}
    </section>
  );
}
