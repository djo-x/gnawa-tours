// Server components for the public site, ported from design/mockup/index.html.
import Link from "next/link";
import type { Program } from "@/types/program";
import type { DynamicSection, HeroSettings } from "@/types/section";
import type { SiteSettings } from "@/lib/content";
import {
  HELLO_MESSAGE,
  LEVEL,
  formatDates,
  formatPrice,
  hasPrice,
  leadLine,
  lines,
  whatsappUrl,
  type Region,
} from "@/lib/site";
import { ArtImg, DESERT, Img } from "@/components/site/img";
import { Gallery, type Shot } from "@/components/site/gallery";
import { Reviews, type Review } from "@/components/site/reviews";
import { TripMap } from "@/components/site/map";
import { BookingForm } from "@/components/site/booking-form";
import type { NavLink } from "@/components/site/header";

export const tripPath = (slug: string) => `/voyages/${slug}`;

/* ---------- small pieces ---------- */

export function Paras({ text }: { text: string | null | undefined }) {
  return (
    <>
      {lines(text).map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </>
  );
}

function Sub({ s }: { s: DynamicSection }) {
  return s.subtitle ? <p className="sub">{s.subtitle}</p> : null;
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <>
      {items.map((q, i) => (
        <details key={i}>
          <summary>{q.q}</summary>
          <p>{q.a}</p>
        </details>
      ))}
    </>
  );
}

export function Logo({ settings }: { settings: SiteSettings }) {
  return settings.site_logo ? <Img src={settings.site_logo} sizes="60px" /> : null;
}

/* ---------- section content, read defensively ---------- */

const text = (c: Record<string, unknown>, k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");
const list = (c: Record<string, unknown>, k: string): Record<string, unknown>[] =>
  Array.isArray(c[k]) ? (c[k] as unknown[]).filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];

export function sectionReviews(s: DynamicSection): Review[] | null {
  if (!Array.isArray(s.content.quotes)) return null;
  return list(s.content, "quotes")
    .map((q) => ({
      name: String(q.name ?? ""),
      location: String(q.location ?? ""),
      text: String(q.text ?? ""),
      rating: Number(q.rating) || 5,
    }))
    .filter((q) => q.text.trim());
}

function galleryShots(s: DynamicSection): Shot[] {
  const images = Array.isArray(s.content.images) ? (s.content.images as unknown[]) : [];
  const captions = Array.isArray(s.content.captions) ? (s.content.captions as unknown[]) : [];
  return images
    .map((u, i) => ({ src: typeof u === "string" ? u.trim() : "", caption: typeof captions[i] === "string" ? (captions[i] as string) : "" }))
    .filter((x) => x.src);
}

function cards(s: DynamicSection) {
  return list(s.content, "cards")
    .map((k) => ({ title: String(k.title ?? ""), description: String(k.description ?? "") }))
    .filter((k) => k.title || k.description);
}

function faqItems(s: DynamicSection) {
  return list(s.content, "items")
    .map((q) => ({ q: String(q.q ?? ""), a: String(q.a ?? "") }))
    .filter((q) => q.q.trim());
}

/** False when a section would be empty on the page (no reviews, no photos...). */
export function isRendered(s: DynamicSection): boolean {
  switch (s.layout_type) {
    case "grid":
      return cards(s).length > 0;
    case "full-bleed":
      return galleryShots(s).length > 0;
    case "faq":
      return faqItems(s).length > 0;
    case "text-left":
    case "text-right": {
      const r = sectionReviews(s);
      return r === null || r.length > 0;
    }
    default:
      return true;
  }
}

/** Header links: Voyages plus visible sections, except the bivouac and the reviews. */
export function homeLinks(sections: DynamicSection[], prefix: "" | "/"): NavLink[] {
  return [
    { href: `${prefix}#voyages`, label: "Voyages" },
    ...sections
      .filter((s) => isRendered(s) && !["bivouac", "testimonials"].includes(s.section_key))
      .map((s) => ({ href: `${prefix}#${s.section_key}`, label: s.nav_title || s.title })),
  ];
}

/* ---------- home ---------- */

export function Hero({
  hero,
  programs,
  settings,
}: {
  hero: HeroSettings;
  programs: Program[];
  settings: SiteSettings;
}) {
  const style = { "--veil": hero.overlay_opacity } as React.CSSProperties;
  return (
    <section className="hero" id="accueil" style={style}>
      {hero.background_image ? (
        <Img className="ph" src={hero.background_image} sizes="100vw" priority />
      ) : (
        <div className="scene" role="img" aria-label="Caravane de dromadaires sur une dune au lever du soleil">
          <ArtImg className="cl" src={DESERT("aube-ciel.webp")} mobileSrc={DESERT("aube-ciel-m.webp")} sizes="100vw" priority />
          <div className="disc" />
          <ArtImg className="du" src={DESERT("aube-dunes.webp")} mobileSrc={DESERT("aube-dunes-m.webp")} sizes="100vw" priority />
        </div>
      )}
      <div className="h-in">
        <h1>{hero.headline}</h1>
        {hero.subheadline ? <p>{hero.subheadline}</p> : null}
        <div className="acts">
          {hero.cta_text ? (
            <a className="btn" href="#voyages">
              {hero.cta_text}
            </a>
          ) : null}
          <a className="ln" href={whatsappUrl(settings.whatsapp_number, HELLO_MESSAGE(settings.site_name))}>
            Nous écrire
          </a>
        </div>
      </div>
      {programs.length > 0 ? (
        <nav className="next" aria-label="Nos voyages">
          {programs.slice(0, 4).map((p) => (
            <Link key={p.id} href={tripPath(p.slug)}>
              {p.title}
              <small>{p.duration.split(" / ")[0]}</small>
            </Link>
          ))}
        </nav>
      ) : null}
    </section>
  );
}

export function TripCard({ p, region }: { p: Program; region: Region }) {
  return (
    <Link className="trip-c" href={tripPath(p.slug)}>
      {p.cover_image ? <Img src={p.cover_image} sizes="(max-width:999px) 100vw, 52vw" /> : null}
      <div>
        <h3>{p.title}</h3>
        <p>{leadLine(p.description)}</p>
        <div className="meta">
          <span className="when">{formatDates(p)}</span>
          <span>
            {p.duration} · {LEVEL[p.difficulty]}
          </span>
          <span className="cost">
            <b>{formatPrice(p, region)}</b>
            {hasPrice(p, region) ? " par personne" : null}
          </span>
        </div>
        <span className="ln">Découvrir ce voyage</span>
      </div>
    </Link>
  );
}

export function Trips({ programs, region }: { programs: Program[]; region: Region }) {
  return (
    <div className={programs.length > 4 ? "trips many" : "trips"}>
      {programs.map((p) => (
        <TripCard key={p.id} p={p} region={region} />
      ))}
    </div>
  );
}

export function Voyages({
  programs,
  region,
  settings,
}: {
  programs: Program[];
  region: Region;
  settings: SiteSettings;
}) {
  return (
    <section className="v-in" id="voyages">
      <div className="wrap">
        <h2>Nos voyages</h2>
        <p className="sub">
          En petit groupe. Vol depuis {settings.departure_city}, transport, guides, repas et bivouac sont inclus.
        </p>
      </div>
      {programs.length > 0 ? <Trips programs={programs} region={region} /> : null}
    </section>
  );
}

/* ---------- dynamic sections, one layout per layout_type ---------- */

export function Section({
  s,
  programs,
  settings,
}: {
  s: DynamicSection;
  programs: Program[];
  settings: SiteSettings;
}) {
  const c = s.content;
  const id = s.section_key || undefined;
  if (!isRendered(s)) return null;

  switch (s.layout_type) {
    case "centered": {
      const image = text(c, "image");
      return (
        <section className="centered lt" id={id}>
          <div className="wrap">
            <div>
              <h2>{s.title}</h2>
              <Sub s={s} />
            </div>
            <div className="tx">
              <Paras text={text(c, "text")} />
            </div>
          </div>
          {image ? (
            <figure>
              <Img src={image} sizes="100vw" />
            </figure>
          ) : null}
        </section>
      );
    }
    case "grid":
      return (
        <section className="grid-s lt" id={id}>
          <Img src={s.background_image || DESERT("jour.webp")} sizes="100vw" />
          <div className="wrap">
            <h2>{s.title}</h2>
            <Sub s={s} />
            <ul className="cards">
              {cards(s).map((k, i) => (
                <li key={i}>
                  <h3>{k.title}</h3>
                  <p>{k.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    case "map":
      return (
        <section className="map-s lt" id={id}>
          <div className="wrap">
            <div>
              <h2>{s.title}</h2>
              <Sub s={s} />
              <div className="tx">
                <Paras text={text(c, "text")} />
              </div>
            </div>
            <div>
              <TripMap programs={programs} departureCity={settings.departure_city} />
            </div>
          </div>
        </section>
      );
    case "full-bleed":
      return (
        <section className="gal lt" id={id}>
          <h2>{s.title}</h2>
          <Paras text={text(c, "text")} />
          <Gallery shots={galleryShots(s)} limit={6} />
        </section>
      );
    case "faq":
      return (
        <section className="faq-s" id={id}>
          <div className="wrap faq">
            <h2>{s.title}</h2>
            <div>
              <Faq items={faqItems(s)} />
            </div>
          </div>
        </section>
      );
    default: {
      const reviews = sectionReviews(s);
      if (reviews) {
        return (
          <section className="q-s" id={id}>
            <Img src={s.background_image || DESERT("soir.webp")} sizes="100vw" />
            <div className="wrap">
              <h2>{s.title}</h2>
              <Reviews reviews={reviews} />
              <Sub s={s} />
            </div>
          </section>
        );
      }
      const image = text(c, "image");
      return (
        <section className={s.layout_type === "text-right" ? "side" : "side l"} id={id}>
          {image ? (
            <figure>
              <Img src={image} sizes="(max-width:900px) 100vw, 64vw" />
            </figure>
          ) : null}
          <div>
            <h2>{s.title}</h2>
            <Sub s={s} />
            <div className="tx">
              <Paras text={text(c, "text")} />
            </div>
          </div>
        </section>
      );
    }
  }
}

/* ---------- the night: booking, then the footer ---------- */

export function Night({
  programs,
  settings,
  agencyLinks,
  selectedId,
  region,
}: {
  programs: Program[];
  settings: SiteSettings;
  agencyLinks: NavLink[];
  selectedId?: string;
  region: Region;
}) {
  const word = (settings.site_name.split(/\s+/)[0] || settings.site_name).toUpperCase();
  return (
    <div className="night-s" id="reserver">
      <div className="ciel">
        <ArtImg
          src={DESERT("nuit-ciel.webp")}
          mobileSrc={DESERT("nuit-ciel-m.webp")}
          media="(max-aspect-ratio:1/1)"
          sizes="100vw"
        />
        <section className="wrap book" aria-labelledby="reserver-titre">
          <div>
            <h2 id="reserver-titre">On part quand ?</h2>
            <p>Répondez à ces quelques questions. Votre message WhatsApp s’écrit tout seul, il ne reste qu’à l’envoyer.</p>
          </div>
          <BookingForm
            programs={programs.map((p) => ({
              id: p.id,
              title: p.title,
              duration: p.duration,
              dates: p.start_date ? formatDates(p) : null,
            }))}
            selectedId={selectedId}
            siteName={settings.site_name}
            whatsappNumber={settings.whatsapp_number}
            region={region}
          />
        </section>
        <div className="hor" aria-hidden="true">
          <div className="word">{word}</div>
          <Img className="dunes" src={DESERT("nuit-dunes.webp")} sizes="(max-width:700px) 190vw, 100vw" />
        </div>
      </div>
      <footer className="foot">
        <div className="wrap">
          <div className="f-in">
            <div>
              <b>{settings.site_name}</b>
              {settings.address}
            </div>
            <div>
              <b>Voyages</b>
              {programs.map((p) => (
                <Link key={p.id} href={tripPath(p.slug)}>
                  {p.title}
                </Link>
              ))}
            </div>
            <div>
              <b>L’agence</b>
              {agencyLinks.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
            <div>
              <b>Contact</b>
              <a href={whatsappUrl(settings.whatsapp_number, HELLO_MESSAGE(settings.site_name))}>
                WhatsApp{settings.contact_phone ? ` ${settings.contact_phone}` : ""}
              </a>
              {settings.contact_email ? <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a> : null}
              {settings.instagram_url ? (
                <a href={settings.instagram_url} rel="noopener noreferrer">
                  Instagram
                </a>
              ) : null}
            </div>
          </div>
          <p className="legal">
            © {new Date().getFullYear()} {settings.site_name} · <Link href="/confidentialite">Confidentialité</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

