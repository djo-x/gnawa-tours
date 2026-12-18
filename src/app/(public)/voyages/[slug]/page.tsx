import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getGeoCountryFromHeaders } from "@/lib/geo";
import { getProgramBySlug, getSiteContent } from "@/lib/content";
import {
  LEVEL,
  absoluteUrl,
  formatDates,
  formatPrice,
  hasPrice,
  leadLine,
  lines,
  priceValue,
  regionFromCountry,
} from "@/lib/site";
import { Header, type NavLink } from "@/components/site/header";
import { Faq, Logo, Night, Paras, Trips, homeLinks, tripPath } from "@/components/site/parts";
import { Img } from "@/components/site/img";
import { Gallery } from "@/components/site/gallery";
import { DaySync } from "@/components/site/day-sync";
import { TripBar } from "@/components/site/trip-bar";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProgramBySlug(slug);
  if (!p) return { title: "Voyage introuvable", robots: { index: false } };
  const description = leadLine(p.description) || `${p.title}, ${p.duration}`;
  const url = tripPath(p.slug);
  const images = [{ url: p.cover_image ? absoluteUrl(p.cover_image) : "/images/og-image.jpg" }];
  // "Tadrart Rouge, circuit de 8 jours dans le Sahara algérien | Gnaoua Tours"
  const days = p.duration.split(" / ")[0].trim();
  const title = `${p.title}, circuit de ${days} dans le Sahara algérien`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: "fr_FR", siteName: "Gnaoua Tours", images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

const moon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
  </svg>
);

const back = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export default async function TripPage({ params }: Params) {
  const { slug } = await params;
  const { programs, sections, settings } = await getSiteContent();
  const p = programs.find((x) => x.slug === slug);
  if (!p) notFound();

  const region = regionFromCountry(getGeoCountryFromHeaders(await headers()));
  const desc = lines(p.description);
  const cover = p.cover_image;
  const others = programs.filter((x) => x.id !== p.id);
  const days = p.itinerary;
  const hasDuo = p.included.length > 0 || p.packing.length > 0;
  const hasLower = p.gallery_urls.length > 0 || hasDuo || p.faq.length > 0;
  const price = formatPrice(p, region);
  const dates = formatDates(p);
  const links = homeLinks(sections, "/");

  const tripLinks: NavLink[] = [
    { href: "#apercu", label: "Aperçu" },
    ...(days.length ? [{ href: "#jours", label: "Programme" }] : []),
    ...(p.gallery_urls.length ? [{ href: "#photos", label: "Photos" }] : []),
    ...(p.included.length ? [{ href: "#inclus", label: "Inclus" }] : []),
    ...(p.packing.length ? [{ href: "#sac", label: "Dans le sac" }] : []),
    ...(p.faq.length ? [{ href: "#faq-v", label: "Questions" }] : []),
  ];

  const offer = priceValue(p, region) ?? priceValue(p, region === "DZ" ? "INTL" : "DZ");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: p.title,
    description: leadLine(p.description) || undefined,
    url: absoluteUrl(tripPath(p.slug)),
    ...(cover ? { image: absoluteUrl(cover) } : {}),
    provider: { "@type": "TravelAgency", name: settings.site_name, url: absoluteUrl("/") },
    ...(days.length
      ? {
          itinerary: {
            "@type": "ItemList",
            itemListElement: days.map((d, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: `Jour ${d.day} : ${d.title}`,
            })),
          },
        }
      : {}),
    ...(offer
      ? {
          offers: {
            "@type": "Offer",
            price: offer.value,
            priceCurrency: offer.currency,
            url: absoluteUrl(tripPath(p.slug)),
          },
        }
      : {}),
  };

  return (
    <>
      <Header
        siteName={settings.site_name}
        logo={<Logo settings={settings} />}
        brandHref="/"
        links={links}
        bookHref="#reserver"
        tripLinks={tripLinks}
      />
      <main id="contenu">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <section className="t-hero">
          {cover ? <Img src={cover} sizes="100vw" priority /> : null}
          <div>
            <Link className="back" href="/#voyages">
              {back}Tous les voyages
            </Link>
            <h1>{p.title}</h1>
          </div>
        </section>

        <section className="t-a" id="apercu">
          <div className="wrap">
            <div>
              {desc[0] ? <p className="big">{desc[0]}</p> : null}
              {desc.length > 1 ? (
                <div className="tx">
                  <Paras text={desc.slice(1).join("\n")} />
                </div>
              ) : null}
              {p.notice ? <p className="warn">{p.notice}</p> : null}
              {p.highlights.length ? (
                <ul className="hl">
                  {p.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div>
              <p className="pr">
                {price}
                {hasPrice(p, region) ? <small>par personne</small> : null}
              </p>
              <dl className="facts">
                <div>
                  <dt>Départ</dt>
                  <dd>{dates}</dd>
                </div>
                <div>
                  <dt>Durée</dt>
                  <dd>{p.duration}</dd>
                </div>
                <div>
                  <dt>Difficulté</dt>
                  <dd>{LEVEL[p.difficulty]}</dd>
                </div>
                {p.facts.map((f, i) => (
                  <div key={i}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
              <a className="btn" href="#reserver">
                Demander ce voyage
              </a>
            </div>
          </div>
        </section>

        {days.length ? (
          <section className="days" id="jours">
            <div className="d-im" aria-hidden="true">
              {days.map((d, i) => {
                const src = d.image || cover;
                return src ? (
                  <Img key={i} src={src} sizes="(max-width:900px) 1px, 53vw" className={i ? "" : "on"} />
                ) : (
                  <span key={i} className={i ? "" : "on"} />
                );
              })}
            </div>
            <div className="d-li">
              <h2>Jour par jour</h2>
              {days.map((d, i) => (
                <article className="day" key={i}>
                  {d.image ? (
                    <figure>
                      <Img src={d.image} sizes="(max-width:900px) 100vw, 1px" />
                    </figure>
                  ) : null}
                  <b>Jour {d.day}</b>
                  <h3>{d.title}</h3>
                  <ul>
                    {lines(d.description).map((l, j) => (
                      <li key={j}>{l}</li>
                    ))}
                  </ul>
                  {d.night ? (
                    <p className="night">
                      {moon}
                      {d.night}
                    </p>
                  ) : null}
                </article>
              ))}
              <p className="note">L’itinéraire peut être adapté selon les conditions météorologiques ou locales.</p>
            </div>
            <DaySync />
          </section>
        ) : null}

        {hasLower ? (
          <div className="t-b lt">
            <div className="wrap">
              {p.gallery_urls.length ? (
                <section id="photos">
                  <h2>En images</h2>
                  <Gallery
                    shots={p.gallery_urls.map((src, i) => ({
                      src,
                      caption: "",
                      alt: `${p.title}, Sahara algérien, photo ${i + 1} sur ${p.gallery_urls.length}`,
                    }))}
                  />
                </section>
              ) : null}
              {hasDuo ? (
                <section className="duo">
                  {p.included.length ? (
                    <div id="inclus">
                      <h2>Tout est compris</h2>
                      <ul className="ck">
                        {p.included.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {p.packing.length ? (
                    <div id="sac">
                      <h2>Dans votre sac</h2>
                      <ul className="ck">
                        {p.packing.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </section>
              ) : null}
              {p.faq.length ? (
                <section className="faq" id="faq-v">
                  <h2>Bon à savoir</h2>
                  <div>
                    <Faq items={p.faq} />
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        ) : null}

        {others.length ? (
          <section className="oth">
            <h2>Ou bien partir vers</h2>
            <Trips programs={others} region={region} />
          </section>
        ) : null}
      </main>
      <Night programs={programs} settings={settings} agencyLinks={links.slice(1)} selectedId={p.id} region={region} />
      <TripBar price={price} perPerson={hasPrice(p, region)} when={p.start_date ? dates : p.duration} />
    </>
  );
}
