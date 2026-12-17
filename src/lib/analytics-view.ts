// Helpers for the admin statistics page: periods, labels and the shape analytics_summary returns.

export type Row = { label: string; visitors?: number; n?: number };

export interface Summary {
  visitors: number;
  pageviews: number;
  bounce: number | null;
  avg_seconds: number | null;
  days: { day: string; visitors: number; pageviews: number }[];
  pages: Row[];
  referrers: Row[];
  campaigns: Row[];
  countries: Row[];
  cities: Row[];
  devices: Row[];
  browsers: Row[];
  systems: Row[];
  languages: Row[];
  clicks: Row[];
  scroll: { label: number; n: number }[];
  funnel: { visitors: number; trip_views: number; form_start: number; submitted: number };
}

export const EMPTY_SUMMARY: Summary = {
  visitors: 0,
  pageviews: 0,
  bounce: null,
  avg_seconds: null,
  days: [],
  pages: [],
  referrers: [],
  campaigns: [],
  countries: [],
  cities: [],
  devices: [],
  browsers: [],
  systems: [],
  languages: [],
  clicks: [],
  scroll: [],
  funnel: { visitors: 0, trip_views: 0, form_start: 0, submitted: 0 },
};

export const PERIODS = [
  { key: "1", label: "Aujourd’hui", days: 1 },
  { key: "7", label: "7 jours", days: 7 },
  { key: "30", label: "30 jours", days: 30 },
  { key: "90", label: "90 jours", days: 90 },
  { key: "365", label: "12 mois", days: 365 },
] as const;

/** Day as Algiers sees it, YYYY-MM-DD. */
export function algiersDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers" }).format(d);
}

/**
 * The chosen period and the one just before it, same length. "Today" starts at midnight in Algiers
 * (UTC+1, no daylight saving); longer periods end now and count whole days back.
 */
export function periodRange(key: string | undefined, now = new Date()) {
  const period = PERIODS.find((p) => p.key === key) ?? PERIODS[2];
  const todayStart = new Date(`${algiersDay(now)}T00:00:00+01:00`);
  const since = new Date(todayStart.getTime() - (period.days - 1) * 86_400_000);
  const span = now.getTime() - since.getTime();
  return { period, since, until: now, prevSince: new Date(since.getTime() - span), prevUntil: since };
}

/** Every day of the period, with zeros where nobody came, so the chart has no holes. */
export function fillDays(days: Summary["days"], since: Date, until: Date): Summary["days"] {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const out: Summary["days"] = [];
  for (let t = since.getTime(); t <= until.getTime(); t += 86_400_000) {
    const day = algiersDay(new Date(t));
    if (out.at(-1)?.day === day) continue;
    out.push(byDay.get(day) ?? { day, visitors: 0, pageviews: 0 });
  }
  return out;
}

/** "+12 %", "−5 %", or null when there is nothing to compare with. */
export function delta(now: number, before: number): { text: string; up: boolean } | null {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return { text: `${pct >= 0 ? "+" : "−"}${Math.abs(pct)} %`, up: pct >= 0 };
}

export function duration(seconds: number | null): string {
  if (!seconds) return "0 s";
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

const CLICKS: Record<string, string> = {
  book_nav: "Réserver (menu)",
  book_menu: "Réserver (menu mobile)",
  book_tripbar: "Réserver (barre du voyage)",
  booking_start: "Formulaire commencé",
  booking_submit: "Demande envoyée",
  whatsapp: "WhatsApp",
  email: "E-mail",
  phone: "Téléphone",
  instagram: "Instagram",
  facebook: "Facebook",
};

export function clickLabel(name: string): string {
  if (CLICKS[name]) return CLICKS[name];
  if (name.startsWith("out:")) return `Lien vers ${name.slice(4)}`;
  return name;
}

export function pageLabel(path: string, trips: Record<string, string>): string {
  if (path === "/") return "Accueil";
  if (path === "/confidentialite") return "Confidentialité";
  const m = path.match(/^\/voyages\/([^/]+)\/?$/);
  if (m) return trips[m[1]] ?? `Voyage : ${m[1]}`;
  return path;
}

const DEVICES: Record<string, string> = { mobile: "Mobile", tablet: "Tablette", desktop: "Ordinateur" };
export const deviceLabel = (d: string) => DEVICES[d] ?? "Autre";

export function countryLabel(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "Inconnu";
  try {
    const name = new Intl.DisplayNames(["fr"], { type: "region" }).of(code) ?? code;
    const flag = String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
    return `${flag} ${name}`;
  } catch {
    return code;
  }
}

export function languageLabel(code: string): string {
  if (!/^[a-z]{2}$/.test(code)) return "Inconnue";
  try {
    const name = new Intl.DisplayNames(["fr"], { type: "language" }).of(code) ?? code;
    return name.charAt(0).toUpperCase() + name.slice(1);
  } catch {
    return code;
  }
}
