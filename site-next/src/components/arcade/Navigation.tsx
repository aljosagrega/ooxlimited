"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="OOX Limited home">
      <Image src="/arcade/ooxlogo.svg" alt="OOX Limited" width={45} height={45} unoptimized loading="eager" />
    </Link>
  );
}

type MenuProps = { items: { url: string; label: string }[] };

export function MenuLinks({ items }: MenuProps) {
  const path = usePathname();
  return items.map(({ url, label }) => {
    // Native fragment links scroll again even when the URL already ends in
    // #games. The app router can treat that repeat click as a no-op.
    if (path === "/" && url === "/#games") {
      return (
        <a key={url} href="#games">
          {label}
        </a>
      );
    }
    const active =
      url === path ||
      (url === "/services/" && path.startsWith("/service/")) ||
      (url === "/game-development-team/" && path.startsWith("/team/"));
    return (
      <Link key={url} href={url} aria-current={active ? "page" : undefined}>
        {label}
      </Link>
    );
  });
}

export default function Navigation({ items }: MenuProps) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      className="mast"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div
        className="wrap mast-row"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        <Logo />
        <nav id="main-menu" aria-label="Main" className={open ? "is-open" : undefined}>
          <MenuLinks items={items} />
        </nav>
        <Link className="btn contact" href="/contact-us/">
          Get in touch <ArrowUpRight size={20} />
        </Link>
        <button
          className="round burger"
          ref={toggle}
          aria-controls="main-menu"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={(event) => {
            if (!open && event.detail === 0) {
              requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>("#main-menu a")?.focus());
            }
            setOpen(!open);
          }}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
