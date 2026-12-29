import StudioImage from "./StudioImage";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight, Mail, Trophy } from "lucide-react";
import { getTeam } from "@/lib/content";
import { company } from "@/lib/company";
import { studioQuestions } from "@/lib/studioQuestions";
import { copyFor, serviceCopy, textContent } from "@/lib/studioContent";
import Artwork from "./Artwork";
import type { Service, TeamMember } from "@/lib/types";
import { ContactCallout, Platforms } from "./Home";
import AnniversaryPhoto from "./AnniversaryPhoto";
import { ServiceBanner, ServiceLinks } from "./ServiceArt";
import Enquiry from "./Enquiry";

const introArt = {
  about: "The OOX pug, duck and sprout following a treasure map in a hot air balloon",
  crew: "The OOX pug, duck and sprout posing for a group photo in the studio",
  journal: "The OOX pug typing a story on a turquoise typewriter",
  lost: "A duck with a treasure map trying to find a way across a broken bridge",
};

type IntroProps = {
  title: React.ReactNode;
  children?: React.ReactNode;
  art?: keyof typeof introArt;
};

export function PageIntro({ title, children, art }: IntroProps) {
  return (
    <header className={art ? "page-intro illustrated-intro" : "page-intro"}>
      <div className="wrap">
        <div>
          <h1 className="display">{title}</h1>
          {children}
        </div>
        {art && (
          <figure className="art-print">
            <Artwork
              src={`/arcade/${art}.webp`}
              alt={introArt[art]}
              width={1280}
              height={640}
              loading="eager"
              fetchPriority="high"
            />
          </figure>
        )}
      </div>
    </header>
  );
}

function Details({ rows }: { rows: { question: string; answer: string }[] }) {
  return rows.map(({ question, answer }, i) => (
    <details key={i}>
      <summary>{question}</summary>
      <p>{textContent(answer)}</p>
    </details>
  ));
}

export function About() {
  const copy = copyFor("about-us");
  const title = copy(1);
  return (
    <>
      <PageIntro
        title={
          title === "About OOX Limited" ? (
            <>
              About <span className="studio-name">OOX Limited</span>
            </>
          ) : (
            title
          )
        }
        art="about"
      >
        <p>{copy(3)}</p>
        <a className="plain anniversary-link" href="#anniversary">
          <Trophy size={20} /> Our fifth anniversary <ArrowDown size={18} />
        </a>
      </PageIntro>
      <section className="wrap story">
        <div className="story-intro">
          <h2 className="display">Our story</h2>
          <p>{copy(4)}</p>
          <Artwork width={1024} height={576} src="/arcade/cover.webp" alt="OOX game characters" />
          <Link className="btn" href="/game-development-team/">
            Meet the team <ArrowUpRight />
          </Link>
        </div>
        <div className="steps">
          {[17, 20, 23, 26, 29, 32, 201].map((n) => (
            <div key={n} id={n === 201 ? "anniversary" : undefined}>
              <b>{copy(n)}</b>
              <div>
                <h3>{copy(n + 1)}</h3>
                <p>{copy(n + 2)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <AnniversaryPhoto />
      <section className="wrap prose">
        <h2>{copy(5)}</h2>
        <Details rows={[6, 8, 10, 12].map((n) => ({ question: copy(n), answer: copy(n + 1) }))} />
      </section>
      <ContactCallout />
    </>
  );
}

export function Services() {
  const copy = copyFor("services");
  return (
    <>
      <ServiceBanner intro={copy(3)} />
      <section className="wrap section">
        <Platforms />
      </section>
      <ServiceLinks />
      <section className="wrap prose" id="project-questions">
        <h2>Starting a game project</h2>
        <Details rows={studioQuestions} />
      </section>
      <ContactCallout />
    </>
  );
}

export function ServiceDetail({ service }: { service: Service }) {
  const { content, questions } = serviceCopy("service__" + service.slug);
  return (
    <>
      <ServiceBanner service={service} />
      <div className="wrap service-body">
        <article className="prose">
          {content.map(({ heading, text }, i) => {
            if (!text || text === content[i - 1]?.text) return null;
            if (!heading) return <p key={i}>{text}</p>;
            return content[i + 1]?.heading ? <h2 key={i}>{text}</h2> : <h3 key={i}>{text}</h3>;
          })}
          {questions.length > 0 && (
            <>
              <h2>Frequently asked questions</h2>
              <Details rows={questions} />
            </>
          )}
        </article>
        <ServiceLinks current={service.slug} />
      </div>
      <ContactCallout />
    </>
  );
}

export function Team() {
  const copy = copyFor("game-development-team");
  return (
    <>
      <PageIntro
        title={
          <>
            Our <span>team</span>
          </>
        }
        art="crew"
      >
        <p>{copy(3)}</p>
      </PageIntro>
      <section className="wrap team section">
        {getTeam().map((m, i) => (
          <Link key={m.slug} href={"/team/" + m.slug + "/"}>
            <StudioImage
              thumbnail
              sizes="(max-width: 600px) 44vw, (max-width: 1020px) 28vw, 300px"
              loading={i < 4 ? "eager" : "lazy"}
              src={m.photo?.url || "/arcade/logo.png"}
              width={480}
              height={520}
              alt={m.name}
            />
            <h2>{m.name}</h2>
            <p>{m.position}</p>
          </Link>
        ))}
      </section>
      <ContactCallout />
    </>
  );
}

export function Profile({ member }: { member: TeamMember & { teamDirty?: boolean } }) {
  // Migrated team.json contains a common sample biography until a profile is edited.
  const copy = copyFor("team__" + member.slug);
  const paragraphs = member.teamDirty || !copy(2) ? member.bio.split(/\r?\n\s*\r?\n/) : [copy(2), copy(3)];
  return (
    <>
      <div className="wrap profile section">
        <div>
          <StudioImage
            sizes="(max-width: 460px) 90vw, 440px"
            loading="eager"
            width={480}
            height={560}
            src={member.photo?.url || "/arcade/logo.png"}
            alt={member.name}
          />
          <Link href="/game-development-team/" className="plain">
            <ArrowLeft /> All team members
          </Link>
        </div>
        <article className="prose">
          <h1>{member.name}</h1>
          <strong>{member.position}</strong>
          {paragraphs.map((p, i) => (
            <p key={i}>{textContent(p)}</p>
          ))}
          {!!member.skills?.length && (
            <>
              <h2>Skills</h2>
              <ul>
                {member.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </>
          )}
          {!!member.programs?.length && (
            <>
              <h2>Tools</h2>
              <p>{member.programs.join(" · ")}</p>
            </>
          )}
          {!!member.qa?.length && (
            <>
              <h2>Q&amp;A</h2>
              <Details rows={member.qa} />
            </>
          )}
        </article>
      </div>
      <ContactCallout />
    </>
  );
}

export function Contact({ newsletter = false }: { newsletter?: boolean }) {
  const copy = copyFor(newsletter ? "home" : "contact-us");
  const email = company.email;
  return (
    <div className={newsletter ? undefined : "contact-scene"}>
      <div className="wrap contact-page section">
        <div>
          {!newsletter && (
            <figure className="art-print">
              <Artwork
                src="/arcade/contact.webp"
                width={1280}
                height={610}
                loading="eager"
                fetchPriority="high"
                alt="Duck and Sprout delivering a letter on a paper plane above the OOX islands"
              />
            </figure>
          )}
          <h1 className="display">
            {newsletter ? (
              "Studio newsletter"
            ) : (
              <>
                Get in <span>touch</span>
              </>
            )}
          </h1>
          <p>{newsletter ? copy(73) : copy(3)}</p>
          {!newsletter && (
            <details>
              <summary>What happens next?</summary>
              <p>{copy(4)}</p>
            </details>
          )}
          <a className="plain" href={"mailto:" + email}>
            <Mail />
            {email}
          </a>
        </div>
        <Enquiry newsletter={newsletter} />
      </div>
    </div>
  );
}
