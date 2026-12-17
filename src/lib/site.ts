// Pure helpers shared by the public pages, the booking form, the API and the admin.
import type { Difficulty, Program } from "@/types/program";

export type Region = "DZ" | "INTL";

export const LEVEL: Record<Difficulty, string> = {
  easy: "Facile",
  moderate: "Modéré",
  challenging: "Difficile",
  expert: "Expert",
};

export const HELLO_MESSAGE = (siteName: string) =>
  `Bonjour ${siteName}, je voudrais des informations sur vos voyages.`;

export function regionFromCountry(country: string | null | undefined): Region {
  return country === "DZ" ? "DZ" : "INTL";
}

/** Price for the visitor's region, or "Prix sur demande" when empty or 0. */
export function formatPrice(
  p: Pick<Program, "price_eur" | "price_dzd">,
  region: Region
): string {
  const raw = region === "DZ" ? p.price_dzd : p.price_eur;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(value) || value <= 0) return "Prix sur demande";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: region === "DZ" ? "DZD" : "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

/** The price shown in JSON-LD and the bar, or null when there is none. */
export function priceValue(
  p: Pick<Program, "price_eur" | "price_dzd">,
  region: Region
): { value: number; currency: "EUR" | "DZD" } | null {
  const raw = region === "DZ" ? p.price_dzd : p.price_eur;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(value) || value <= 0) return null;
  return { value, currency: region === "DZ" ? "DZD" : "EUR" };
}

/** True when the price for this region is set (formatPrice would not say "sur demande"). */
export function hasPrice(p: Pick<Program, "price_eur" | "price_dzd">, region: Region): boolean {
  return priceValue(p, region) !== null;
}

/** An ISO "YYYY-MM-DD" as a UTC date, or null when it is not one. */
function toDay(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const fmt = (d: Date, withYear: boolean, withMonth = true) =>
  d.toLocaleDateString("fr-FR", {
    day: "numeric",
    ...(withMonth ? { month: "short" } : {}),
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

/**
 * "24 – 31 janv. 2027", "28 janv. – 3 févr. 2027", "28 déc. 2026 – 3 janv. 2027",
 * or "Dates sur demande" without a start date.
 */
export function formatDates(p: Pick<Program, "start_date" | "end_date">): string {
  const start = toDay(p.start_date);
  if (!start) return p.start_date || "Dates sur demande";
  const end = toDay(p.end_date);
  if (!end || end.getTime() <= start.getTime()) return fmt(start, true);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();
  return `${fmt(start, !sameYear, !sameMonth)} – ${fmt(end, true)}`;
}

/** "8 jours / 7 nuits" from the dates, or null when they don't give a length. */
export function durationFromDates(p: Pick<Program, "start_date" | "end_date">): string | null {
  const start = toDay(p.start_date);
  const end = toDay(p.end_date);
  if (!start || !end || end.getTime() < start.getTime()) return null;
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (days === 1) return "1 jour";
  const nights = days - 1;
  return `${days} jours / ${nights} ${nights === 1 ? "nuit" : "nuits"}`;
}

/** Today as "YYYY-MM-DD" in Algeria and France (UTC+1, close enough for a departure day). */
export function todayIso(now = new Date()): string {
  return new Date(now.getTime() + 3_600_000).toISOString().slice(0, 10);
}

/**
 * The trip as the public site shows it: a departure that has passed is dropped
 * ("Dates sur demande"), and upcoming dates set the duration so the two always agree.
 */
export function publicProgram<T extends Pick<Program, "start_date" | "end_date" | "duration">>(
  p: T,
  today = todayIso()
): T {
  if (p.start_date && p.start_date.slice(0, 10) < today) {
    return { ...p, start_date: null, end_date: null };
  }
  const derived = durationFromDates(p);
  return derived ? { ...p, duration: derived } : p;
}

export function lines(text: string | null | undefined): string[] {
  return (text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

/** First line of a description: the lead shown in large type and on the cards. */
export function leadLine(text: string | null | undefined): string {
  return lines(text)[0] || "";
}

export function digitsOnly(value: string | null | undefined): string {
  return (value || "").replace(/\D/g, "");
}

/**
 * A phone number as wa.me wants it: digits only, with the country code.
 * Algerian local numbers (0550 12 34 56) become 213550123456.
 */
export function toWhatsAppNumber(phone: string | null | undefined): string {
  const raw = (phone || "").trim();
  let d = digitsOnly(raw);
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  else if (!raw.startsWith("+") && d.startsWith("0") && d.length === 10) d = `213${d.slice(1)}`;
  else if (!raw.startsWith("+") && /^[567]\d{8}$/.test(d)) d = `213${d}`;
  return d;
}

export function whatsappUrl(number: string | null | undefined, text: string): string {
  return `https://wa.me/${digitsOnly(number)}?text=${encodeURIComponent(text)}`;
}

export interface WhatsAppRequest {
  siteName: string;
  name: string;
  program?: Pick<Program, "title" | "duration"> | null;
  groupSize: number;
  period?: string | null;
  phone: string;
}

export function buildWhatsAppMessage(r: WhatsAppRequest): string {
  const trip = r.program ? `${r.program.title}, ${r.program.duration}` : "à choisir ensemble";
  const period = (r.period || "").trim() || "à définir";
  return [
    `Bonjour ${r.siteName} !`,
    `Je suis ${r.name.trim()}.`,
    `Voyage : ${trip}`,
    `Voyageurs : ${r.groupSize}`,
    `Période : ${period}`,
    `Téléphone : ${r.phone.trim()}`,
  ].join("\n");
}

export type BookingField = "full_name" | "phone";

/** Client-side check of the booking form. Returns the first bad field, or null. */
export function validateBooking(v: {
  full_name: string;
  phone: string;
}): { field: BookingField; message: string } | null {
  if (v.full_name.trim().length < 2) return { field: "full_name", message: "Indiquez votre nom." };
  if (digitsOnly(v.phone).length < 9)
    return { field: "phone", message: "Indiquez un numéro de téléphone complet." };
  return null;
}

/** "Séfar, l'oasis" -> "sefar-l-oasis" */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://gnaoua.tours").replace(/\/+$/, "");
}

/** Absolute URL for a path or an already absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
