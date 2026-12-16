import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Gnaoua Tours, le Sahara algérien du lever aux étoiles",
    template: "%s | Gnaoua Tours",
  },
  description:
    "Circuits en 4x4, oasis et treks dans le Sahara algérien avec des guides touaregs : Tadrart Rouge, Ihrir, Sefar. Départ d’Alger, vol vers Djanet.",
  authors: [{ name: "Gnaoua Tours" }],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Gnaoua Tours",
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
