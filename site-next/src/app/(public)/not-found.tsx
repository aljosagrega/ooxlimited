import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, House } from "lucide-react";
import { PageIntro } from "@/components/arcade/Studio";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <PageIntro
      title={
        <>
          <span className="error-code">404</span> Level not found
        </>
      }
      art="lost"
    >
      <p>We checked the map twice. This page isn’t on it.</p>
      <div className="actions">
        <Link href="/" className="btn">
          <House size={21} /> Back home
        </Link>
        <Link href="/#games" className="plain">
          Explore games <ArrowRight size={20} />
        </Link>
      </div>
    </PageIntro>
  );
}
