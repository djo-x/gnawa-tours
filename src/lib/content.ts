// Supabase reads for the public site: home, trip pages, layout and sitemap.
// Defaults are used ONLY when Supabase is not configured. When it is configured and a
// query fails or returns nothing, the block is empty or hidden and the error is logged.
import { cache } from "react";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import defaults from "@/lib/default-content.json";
import type { FaqItem, ItineraryDay, Program, ProgramFact } from "@/types/program";
import type { DynamicSection, HeroSettings, LayoutType } from "@/types/section";
import { publicProgram } from "@/lib/site";

export interface SiteSettings {
  site_name: string;
  site_logo: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  address: string | null;
  whatsapp_number: string;
  instagram_url: string | null;
  departure_city: string;
  ambient_music_enabled: boolean;
  ambient_music_tracks: string[];
}

export interface SiteContent {
  hero: HeroSettings;
  programs: Program[];
  sections: DynamicSection[];
  settings: SiteSettings;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// Public reads need no session: a plain anon client keeps them cookie-free.
function publicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

/* ---------- normalisation: missing new fields are treated as empty ---------- */

const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const strOrNull = (v: unknown): string | null => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s : null;
};
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
const objList = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];

const DIFFICULTIES = ["easy", "moderate", "challenging", "expert"] as const;

export function normalizeProgram(row: Record<string, unknown>): Program {
  const itinerary: ItineraryDay[] = objList(row.itinerary).map((d, i) => ({
    day: num(d.day) ?? i + 1,
    title: str(d.title),
    description: str(d.description),
    night: strOrNull(d.night),
    image: strOrNull(d.image),
  }));
  const facts: ProgramFact[] = objList(row.facts)
    .map((f) => ({ label: str(f.label), value: str(f.value) }))
    .filter((f) => f.label || f.value);
  const faq: FaqItem[] = objList(row.faq)
    .map((f) => ({ q: str(f.q), a: str(f.a) }))
    .filter((f) => f.q);
  const difficulty = DIFFICULTIES.includes(row.difficulty as (typeof DIFFICULTIES)[number])
    ? (row.difficulty as Program["difficulty"])
    : "moderate";
  return {
    id: str(row.id),
    title: str(row.title),
    slug: str(row.slug),
    description: strOrNull(row.description),
    duration: str(row.duration),
    start_date: strOrNull(row.start_date),
    end_date: strOrNull(row.end_date),
    price_eur: num(row.price_eur),
    price_dzd: num(row.price_dzd),
    difficulty,
    highlights: strList(row.highlights),
    itinerary,
    gallery_urls: strList(row.gallery_urls),
    cover_image: strOrNull(row.cover_image),
    facts,
    notice: strOrNull(row.notice),
    included: strList(row.included),
    packing: strList(row.packing),
    faq,
    latitude: num(row.latitude),
    longitude: num(row.longitude),
    display_order: num(row.display_order) ?? 0,
    is_published: row.is_published !== false,
    created_at: str(row.created_at),
    updated_at: str(row.updated_at),
  };
}

const LAYOUTS: LayoutType[] = ["text-left", "text-right", "centered", "full-bleed", "grid", "faq", "map"];

export function normalizeSection(row: Record<string, unknown>): DynamicSection {
  const content =
    row.content && typeof row.content === "object" && !Array.isArray(row.content)
      ? (row.content as Record<string, unknown>)
      : {};
  return {
    id: str(row.id),
    section_key: str(row.section_key),
    title: str(row.title),
    nav_title: str(row.nav_title) || str(row.title),
    subtitle: strOrNull(row.subtitle),
    content,
    layout_type: LAYOUTS.includes(row.layout_type as LayoutType)
      ? (row.layout_type as LayoutType)
      : "text-left",
    background_image: strOrNull(row.background_image),
    is_visible: row.is_visible !== false,
    display_order: num(row.display_order) ?? 0,
    created_at: str(row.created_at),
    updated_at: str(row.updated_at),
  };
}

function settingText(v: unknown): string | null {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object") {
    const c = v as Record<string, unknown>;
    const inner = c.url ?? c.src ?? c.value;
    if (typeof inner === "string") return inner.trim() || null;
  }
  return null;
}

function settingBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v === 1;
  if (typeof v === "string") return ["true", "1", "yes", "on"].includes(v.trim().toLowerCase());
  return false;
}

function settingList(v: unknown): string[] {
  if (Array.isArray(v)) return strList(v);
  if (typeof v === "string" && v.trim()) {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return strList(parsed);
    } catch {
      return v.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  if (v && typeof v === "object") return strList((v as Record<string, unknown>).tracks);
  return [];
}

const D = defaults.site_settings;

/** Settings: a missing key falls back to the agency's own value from the default content. */
export function normalizeSettings(map: Record<string, unknown>): SiteSettings {
  const has = (k: string) => Object.prototype.hasOwnProperty.call(map, k);
  return {
    site_name: settingText(map.site_name) || D.site_name,
    site_logo: has("site_logo") ? settingText(map.site_logo) : D.site_logo,
    contact_phone: has("contact_phone") ? settingText(map.contact_phone) : D.contact_phone,
    contact_email: has("contact_email") ? settingText(map.contact_email) : D.contact_email,
    address: has("address") ? settingText(map.address) : D.address,
    whatsapp_number: (settingText(map.whatsapp_number) || D.whatsapp_number).replace(/\D/g, ""),
    instagram_url: has("instagram_url") ? settingText(map.instagram_url) : D.instagram_url,
    departure_city: settingText(map.departure_city) || D.departure_city,
    ambient_music_enabled: settingBool(map.ambient_music_enabled),
    ambient_music_tracks: settingList(map.ambient_music_tracks),
  };
}

export function normalizeHero(row: Record<string, unknown> | null): HeroSettings {
  const h = defaults.hero_settings;
  if (!row) return { id: "default", ...h, created_at: "", updated_at: "" };
  const opacity = num(row.overlay_opacity);
  return {
    id: str(row.id),
    headline: str(row.headline),
    subheadline: str(row.subheadline),
    cta_text: str(row.cta_text),
    background_image: strOrNull(row.background_image),
    overlay_opacity: opacity === null ? h.overlay_opacity : Math.min(1, Math.max(0, opacity)),
    created_at: str(row.created_at),
    updated_at: str(row.updated_at),
  };
}

function defaultContent(): SiteContent {
  return {
    hero: normalizeHero(defaults.hero_settings as unknown as Record<string, unknown>),
    programs: defaults.programs
      .map((p) => normalizeProgram(p as unknown as Record<string, unknown>))
      .filter((p) => p.is_published)
      .sort((a, b) => a.display_order - b.display_order)
      .map((p) => publicProgram(p)),
    sections: defaults.dynamic_sections
      .map((s) => normalizeSection(s as unknown as Record<string, unknown>))
      .filter((s) => s.is_visible)
      .sort((a, b) => a.display_order - b.display_order),
    settings: normalizeSettings(defaults.site_settings as Record<string, unknown>),
  };
}

function logError(what: string, error: unknown) {
  console.error(`[content] ${what} failed:`, error instanceof Error ? error.message : error);
}

/** Everything the public pages need, read once per request. */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!isSupabaseConfigured()) return defaultContent();

  const supabase = publicClient();
  const [heroRes, programsRes, sectionsRes, settingsRes] = await Promise.all([
    supabase.from("hero_settings").select("*").limit(1).maybeSingle(),
    supabase.from("programs").select("*").eq("is_published", true).order("display_order"),
    supabase.from("dynamic_sections").select("*").eq("is_visible", true).order("display_order"),
    supabase.from("site_settings").select("key, value"),
  ]).catch((error) => {
    logError("Supabase", error);
    return [null, null, null, null] as const;
  });

  if (heroRes?.error) logError("hero_settings", heroRes.error);
  if (!programsRes || programsRes.error) logError("programs", programsRes?.error);
  if (!sectionsRes || sectionsRes.error) logError("dynamic_sections", sectionsRes?.error);
  if (!settingsRes || settingsRes.error) logError("site_settings", settingsRes?.error);

  const map: Record<string, unknown> = {};
  for (const row of (settingsRes?.data as { key: string; value: unknown }[] | null) ?? []) {
    map[row.key] = row.value;
  }

  return {
    hero: normalizeHero((heroRes?.data as Record<string, unknown> | null) ?? null),
    programs: ((programsRes?.data as Record<string, unknown>[] | null) ?? []).map((row) =>
      publicProgram(normalizeProgram(row))
    ),
    sections: ((sectionsRes?.data as Record<string, unknown>[] | null) ?? []).map(normalizeSection),
    settings: normalizeSettings(map),
  };
});

export async function getProgramBySlug(slug: string): Promise<Program | null> {
  const { programs } = await getSiteContent();
  return programs.find((p) => p.slug === slug) ?? null;
}
