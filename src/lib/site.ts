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

function formatDay(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "12 févr. 2027 au 17 févr. 2027", or "Dates sur demande" without a start date. */
export function formatDates(p: Pick<Program, "start_date" | "end_date">): string {
  if (!p.start_date) return "Dates sur demande";
  return p.end_date
    ? `${formatDay(p.start_date)} au ${formatDay(p.end_date)}`
    : formatDay(p.start_date);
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
