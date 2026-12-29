import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "@fontsource/lilita-one/latin-ext-400.css";
import "@fontsource/lilita-one/extra-400.css";
import "@fontsource-variable/nunito";
import "./globals.css";
import "./home.css";
import "./rush.css";
import "./pages.css";
import "./services.css";
import { getMenus, getSiteSettings } from "@/lib/content";
import { company } from "@/lib/company";
import { SITE_URL } from "@/lib/siteUrl";
import { organizationJsonLd, websiteJsonLd, renderJsonLd } from "@/lib/jsonLd";
import ExtraScripts from "@/components/ExtraScripts";
import CookieConsent from "@/components/CookieConsent";
import Navigation, { Logo, MenuLinks } from "@/components/arcade/Navigation";

// Preload just the two Latin files. Fontsource supplies the remaining glyphs on demand.
const titleFont = localFont({
  src: "../../../node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-lilita",
  fallback: ["Lilita One"],
  adjustFontFallback: false,
});
const bodyFont = localFont({
  src: "../../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  weight: "200 1000",
  variable: "--font-nunito",
  fallback: ["Nunito Variable"],
  adjustFontFallback: false,
});

const settings = getSiteSettings();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: settings.title, template: "%s" },
  description: settings.tagline,
  robots: { index: true, follow: true, "max-image-preview": "large" },
  openGraph: { siteName: settings.title, locale: "en_US", type: "website", images: ["/arcade/cover.webp"] },
  twitter: { card: "summary_large_image" },
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const s = getSiteSettings();
  const menu = getMenus().main;
  const items = menu.filter((m) => m.url !== "/contact-us/").map(({ url, label }) => ({ url, label }));
  if (!items.some((i) => i.url === "/#games")) items.splice(1, 0, { url: "/#games", label: "Games" });
  return (
    <html lang="en-US" data-scroll-behavior="smooth" className={titleFont.variable + " " + bodyFont.variable}>
      <body className="arcade">
        {[organizationJsonLd(), websiteJsonLd()].map((node, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: renderJsonLd(node) }}
          />
        ))}
        <a href="#content" className="skip">
          Skip to content
        </a>
        <Navigation items={items} />
        <main id="content">{children}</main>
        <footer className="footer">
          <div className="wrap">
            <div className="footer-row">
              <div className="footer-company">
                <div className="footer-brand">
                  <Logo />
                  <div>
                    <strong>{company.name}</strong>
                    <span>{s.tagline}</span>
                  </div>
                </div>
                <address>
                  {company.address}
                  <br />
                  Reg. Number {company.registrationNumber}
                  <br />
                  <a className="mail" href={"mailto:" + company.email}>
                    {company.email}
                  </a>
                </address>
              </div>
              <div>
                <MenuLinks items={items} />
              </div>
              <div>
                <Link href="/contact-us/">Contact us</Link>
                <Link href="/newsletter/">Newsletter</Link>
                <a href="https://play.google.com/store/apps/dev?id=5494676111427282329&hl=en">Google Play</a>
              </div>
              <div>
                {s.socialLinks.map((link) => (
                  <a key={link.href} href={link.href}>
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
            <div className="fine">
              <span>
                © {new Date().getFullYear()} {s.title}
              </span>
              <Link href="/privacy/">Privacy</Link>
              <Link href="/terms-of-service/">Terms of service</Link>
              <button data-oox-cookie-settings>Cookie settings</button>
            </div>
            <CookieConsent gaId={s.gaId || undefined} />
          </div>
        </footer>
        {s.headScripts?.trim() && <ExtraScripts html={s.headScripts} />}
      </body>
    </html>
  );
}
