import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight } from "lucide-react";
import { getServices } from "@/lib/content";
import { serviceArt } from "@/lib/serviceArt";
import type { Service } from "@/lib/types";
import Artwork, { artworkSrc } from "./Artwork";

export function ServiceBanner({ service, intro }: { service?: Service; intro?: string }) {
  const title = service?.title ?? "Game development services";
  const cover = serviceArt(service?.slug);
  const split = title.lastIndexOf(" ") + 1 || title.lastIndexOf("-") + 1;
  return (
    <header className="service-banner">
      <div className="wrap">
        <div className="service-lead">
          {service && (
            <Link className="plain" href="/services/#studio-services">
              <ArrowLeft size={18} /> All services
            </Link>
          )}
          <h1 className="display">
            {title.slice(0, split)}
            <span>{title.slice(split)}</span>
          </h1>
          <p>{service ? service.excerpt : intro}</p>
          {service ? (
            <Link className="btn" href="/contact-us/">
              Start a project <ArrowUpRight size={20} />
            </Link>
          ) : (
            <a href="#studio-services" className="btn">
              Explore services <ArrowDown size={20} />
            </a>
          )}
        </div>
        <figure className="art-print">
          <Artwork
            src={cover.src}
            alt={cover.alt}
            width={762}
            height={508}
            loading="eager"
            fetchPriority="high"
          />
        </figure>
      </div>
    </header>
  );
}

const related: Record<string, string[]> = {
  "rapid-prototyping": ["mobile-game-development", "full-cycle-development"],
  "mobile-game-development": ["rapid-prototyping", "art-design-art-direction"],
  "full-cycle-development": ["co-development", "platform-porting"],
  "co-development": ["full-cycle-development", "animation-3d-modeling"],
  "app-development": ["rapid-prototyping", "platform-porting"],
  "real-time-vfx": ["animation-3d-modeling", "game-video-ads"],
  "platform-porting": ["mobile-game-development", "app-development"],
  "animation-3d-modeling": ["real-time-vfx", "art-design-art-direction"],
  "art-design-art-direction": ["animation-3d-modeling", "real-time-vfx"],
  "game-video-ads": ["art-design-art-direction", "mobile-game-development"],
};

export function ServiceLinks({ current }: { current?: string }) {
  const all = getServices();
  const list = current ? all.filter((s) => related[current]?.includes(s.slug)) : all;
  if (!list.length) return null;
  return (
    <nav
      aria-label={current ? "Related services" : "Studio services"}
      className={current ? "related-services" : "wrap service-directory"}
      id="studio-services"
    >
      <h2 className="display">{current ? "More services" : "Studio services"}</h2>
      <div className="service-list">
        {list.map((s) => (
          <Link key={s.slug} href={"/service/" + s.slug + "/"}>
            <picture>
              <source
                type="image/avif"
                media="(max-width: 620px), (min-resolution: 2dppx)"
                srcSet={artworkSrc(serviceArt(s.slug).src)}
              />
              <source media="(max-width: 620px), (min-resolution: 2dppx)" srcSet={serviceArt(s.slug).src} />
              <Image src={serviceArt(s.slug, true).src} unoptimized alt="" width={360} height={240} />
            </picture>
            <div>
              <h3>
                {s.title}
                <ArrowUpRight size={20} />
              </h3>
              {!current && <p>{s.excerpt}</p>}
            </div>
          </Link>
        ))}
      </div>
    </nav>
  );
}
