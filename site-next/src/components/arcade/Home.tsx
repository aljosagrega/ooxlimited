import Link from "next/link";
import StudioImage from "./StudioImage";
import { ArrowRight, ArrowUpRight, Box, CodeXml, Smartphone } from "lucide-react";
import Hero from "./Hero";
import Games from "./Games";
import { copyFor } from "@/lib/studioContent";
import Artwork from "./Artwork";
import { getTeam } from "@/lib/content";

export function ContactCallout() {
  return (
    <div className="wrap callout with-art">
      <Artwork src="/arcade/services/idea.webp" alt="" width={762} height={508} />
      <div>
        <h2 className="display">Have a game idea?</h2>
        <p>Tell us what players do on their first turn. We’ll help you build it.</p>
      </div>
      <Link className="btn" href="/contact-us/">
        Start a project <ArrowUpRight />
      </Link>
    </div>
  );
}

export function Platforms() {
  const copy = copyFor("home");
  return (
    <div className="platforms">
      <div>
        <Smartphone />
        <h3>Mobile games</h3>
        <p>{copy(201)}</p>
      </div>
      <div>
        <CodeXml />
        <h3>HTML5 games</h3>
        <p>{copy(202)}</p>
      </div>
      <div>
        <Box />
        <h3>Roblox games</h3>
        <p>{copy(203)}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const copy = copyFor("home");
  const team = getTeam()
    .filter((t) => t.photo)
    .slice(0, 4);
  return (
    <>
      <Hero welcome={copy(205)} quest={copy(206)} />
      <Games />
      <section className="band">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display">What we build</h2>
            <Link className="plain" href="/services/">
              All services <ArrowRight size={20} />
            </Link>
          </div>
          <Platforms />
        </div>
      </section>
      <section className="wrap process">
        <div>
          <h2 className="display">
            From idea to <span>playable</span>
          </h2>
          <p>{copy(204)}</p>
          <p>{copy(11)}</p>
          <Link href="/service/rapid-prototyping/" className="plain">
            Explore rapid prototyping <ArrowRight size={19} />
          </Link>
        </div>
        <div className="steps">
          {[37, 40, 43].map((n) => (
            <div key={n}>
              <b>{copy(n)}</b>
              <div>
                <h3>{copy(n + 1)}</h3>
                <p>{copy(n + 2)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap studio">
        <div className="portraits">
          {team.map((t) => (
            <Link key={t.slug} href={"/team/" + t.slug + "/"}>
              <StudioImage
                thumbnail
                alt={t.name}
                width={220}
                height={260}
                sizes="(max-width: 600px) 40vw, 220px"
                src={t.photo?.url || "/arcade/logo.png"}
              />
            </Link>
          ))}
        </div>
        <div>
          <h2 className="display">Meet the team</h2>
          <p>Our designers, developers and artists work together from the first prototype through launch.</p>
          <div className="actions">
            <Link href="/game-development-team/" className="btn">
              Our team <ArrowRight />
            </Link>
            <Link className="plain" href="/about-us/">
              About OOX <ArrowRight size={19} />
            </Link>
          </div>
        </div>
      </section>
      <ContactCallout />
    </>
  );
}
