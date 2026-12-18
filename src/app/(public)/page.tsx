import type { Metadata } from "next";
import { headers } from "next/headers";
import { getGeoCountryFromHeaders } from "@/lib/geo";
import { getSiteContent } from "@/lib/content";
import { absoluteUrl, regionFromCountry, siteUrl } from "@/lib/site";
import { Header } from "@/components/site/header";
import { Hero, Logo, Night, Section, Voyages, homeLinks, tripPath } from "@/components/site/parts";

export async function generateMetadata(): Promise<Metadata> {
  const { hero, settings } = await getSiteContent();
  // The words people search for (Djanet, circuits), not the hero slogan.
  const title = `${settings.site_name} : circuits à Djanet et dans le Sahara algérien`;
  const description = hero.subheadline || undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    // A page's openGraph replaces the layout's, so the share image is repeated here:
    // without it, links shared on WhatsApp or Facebook show no picture.
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: settings.site_name,
      title,
      description,
      url: "/",
      images: [{ url: "/images/og-image.jpg", width: 1200, height: 630 }],
    },
  };
}

export default async function HomePage() {
  const region = regionFromCountry(getGeoCountryFromHeaders(await headers()));
  const { hero, programs, sections, settings } = await getSiteContent();
  const links = homeLinks(sections, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: settings.site_name,
    description: hero.subheadline || undefined,
    url: siteUrl(),
    image: absoluteUrl("/images/og-image.jpg"),
    ...(settings.site_logo ? { logo: absoluteUrl(settings.site_logo) } : {}),
    ...(settings.contact_phone ? { telephone: settings.contact_phone } : {}),
    ...(settings.contact_email ? { email: settings.contact_email } : {}),
    ...(settings.address ? { address: settings.address } : {}),
    ...(settings.instagram_url ? { sameAs: [settings.instagram_url] } : {}),
    makesOffer: programs.map((p) => ({
      "@type": "TouristTrip",
      name: p.title,
      url: absoluteUrl(tripPath(p.slug)),
    })),
  };

  return (
    <>
      <Header
        siteName={settings.site_name}
        logo={<Logo settings={settings} />}
        brandHref="#accueil"
        links={links}
        bookHref="#reserver"
      />
      <main id="contenu">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Hero hero={hero} programs={programs} settings={settings} />
        <Voyages programs={programs} region={region} settings={settings} />
        {sections.map((s) => (
          <Section key={s.id} s={s} programs={programs} settings={settings} />
        ))}
      </main>
      <Night programs={programs} settings={settings} agencyLinks={links.slice(1)} region={region} />
    </>
  );
}
