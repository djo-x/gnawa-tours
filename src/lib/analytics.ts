// Audience measurement, server side: turns what the browser sends into one anonymous row.
// Nothing here keeps an IP address or a full user agent: they are reduced to coarse labels
// ("mobile", "Safari", "iOS") and to a one-way key that the database hashes again with a
// secret it deletes every day (see supabase/migrations/012_analytics.sql).
import { createHash } from "node:crypto";
import { z } from "zod";
import { getGeoCountryFromHeaders } from "@/lib/geo";

const short = (max: number) => z.string().trim().max(max).optional();

/** What the tracker in the browser sends. Anything else is refused. */
export const trackSchema = z.object({
  t: z.enum(["pageview", "click", "engagement"]),
  p: z.string().max(300),
  n: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-z0-9_:.-]+$/i)
    .optional(),
  s: z.number().int().min(0).max(100000).optional(), // seconds visible
  d: z.number().int().min(0).max(100).optional(), // scroll depth
  r: short(500), // document.referrer, first page only
  q: short(500), // location.search, first page only, for utm_*
  w: z.number().int().min(0).max(20000).optional(), // viewport width
  l: short(35), // navigator.language
});
export type TrackPayload = z.infer<typeof trackSchema>;

const BOTS =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|scrapy|ahrefs|semrush|bingpreview|vercel/i;

export function isBot(ua: string | null | undefined): boolean {
  return !ua || ua.length < 20 || BOTS.test(ua);
}

export function parseBrowser(ua: string): string {
  if (/edg(e|a|ios)?\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung";
  if (/instagram/i.test(ua)) return "Instagram";
  if (/fban|fbav/i.test(ua)) return "Facebook";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios|chromium/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return "Autre";
}

export function parseOs(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/windows/i.test(ua)) return "Windows";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/cros/i.test(ua)) return "ChromeOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Autre";
}

/** Coarse device class, from the viewport when the browser sent it, else from the user agent. */
export function deviceClass(width: number | undefined, ua: string): "mobile" | "tablet" | "desktop" {
  if (width && width > 0) return width < 768 ? "mobile" : width < 1100 ? "tablet" : "desktop";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

/** Path only: no query string, no fragment, nothing that could carry personal data. */
export function cleanPath(p: string): string {
  const path = p.split(/[?#]/)[0] || "/";
  return path.startsWith("/") ? path.slice(0, 200) : "/";
}

/** Referrer reduced to its domain; null for direct visits and links inside the site. */
export function referrerDomain(ref: string | undefined, ownHost: string | null): string | null {
  if (!ref) return null;
  try {
    const host = new URL(ref).hostname.replace(/^(www|m|l|lm)\./, "").toLowerCase();
    const own = (ownHost ?? "").split(":")[0].replace(/^www\./, "").toLowerCase();
    if (!host || host === own) return null;
    return host.slice(0, 100);
  } catch {
    return null;
  }
}

export function utm(search: string | undefined): { utm_source?: string; utm_medium?: string; utm_campaign?: string } {
  if (!search) return {};
  const q = new URLSearchParams(search);
  const pick = (k: string) => q.get(k)?.trim().toLowerCase().slice(0, 60) || undefined;
  return { utm_source: pick("utm_source"), utm_medium: pick("utm_medium"), utm_campaign: pick("utm_campaign") };
}

export function clientIp(headers: Headers): string {
  return (headers.get("x-forwarded-for")?.split(",")[0] || headers.get("x-real-ip") || "").trim();
}

/** sha256 of IP + user agent + site: never stored as is, the database salts it again. */
export function clientKey(ip: string, ua: string, host: string): string {
  return createHash("sha256").update(`${ip}|${ua}|${host}`).digest("hex");
}

/** A logged-in admin browsing the site is not a visitor. */
export function isAdminRequest(cookieHeader: string | null): boolean {
  return Boolean(cookieHeader && /(^|;\s*)sb-[^=]+-auth-token/.test(cookieHeader));
}

function decodeHeader(v: string | null): string | null {
  if (!v) return null;
  try {
    return decodeURIComponent(v).slice(0, 60);
  } catch {
    return v.slice(0, 60);
  }
}

/** The row analytics_track stores, built from the payload and the request headers. */
export function buildEvent(body: TrackPayload, headers: Headers) {
  const ua = headers.get("user-agent") ?? "";
  const isPage = body.t === "pageview";
  return {
    type: body.t,
    path: cleanPath(body.p),
    name: body.t === "click" ? body.n?.toLowerCase() ?? null : null,
    seconds: body.t === "engagement" ? Math.min(body.s ?? 0, 1800) : null,
    scroll: body.t === "engagement" && body.d !== undefined ? Math.min(100, Math.round(body.d / 25) * 25) : null,
    referrer: isPage ? referrerDomain(body.r, headers.get("host")) : null,
    ...(isPage ? utm(body.q) : {}),
    country: getGeoCountryFromHeaders(headers),
    region: decodeHeader(headers.get("x-vercel-ip-country-region")),
    city: decodeHeader(headers.get("x-vercel-ip-city")),
    device: deviceClass(body.w, ua),
    browser: parseBrowser(ua),
    os: parseOs(ua),
    lang: body.l?.slice(0, 2).toLowerCase() || null,
  };
}

// A small per-instance brake against floods. Serverless instances do not share it: it only
// stops one client hammering one instance, which is all a site this size needs.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
const hits = new Map<string, { start: number; count: number }>();

export function overLimit(key: string, now = Date.now()): boolean {
  const h = hits.get(key);
  if (!h || now - h.start > WINDOW_MS) {
    if (hits.size > 5000) hits.clear();
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  h.count += 1;
  return h.count > MAX_PER_WINDOW;
}
