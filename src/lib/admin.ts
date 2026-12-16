import type { BookingStatus } from "@/types/booking";
import { toWhatsAppNumber } from "@/lib/site";

/** Booking statuses in the order a request moves through them. */
export const BOOKING_STATUSES: BookingStatus[] = ["new", "contacted", "confirmed", "cancelled"];

export const STATUS: Record<BookingStatus, { label: string; plural: string; dot: string; pill: string }> = {
  new: { label: "Nouvelle", plural: "Nouvelles", dot: "bg-blue-500", pill: "bg-blue-50 text-blue-700 ring-blue-600/15" },
  contacted: { label: "Contactée", plural: "Contactées", dot: "bg-amber-500", pill: "bg-amber-50 text-amber-800 ring-amber-600/20" },
  confirmed: { label: "Confirmée", plural: "Confirmées", dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  cancelled: { label: "Annulée", plural: "Annulées", dot: "bg-stone-400", pill: "bg-stone-100 text-stone-600 ring-stone-500/15" },
};

/** WhatsApp link to answer a request, or null when the number is unusable. */
export function replyUrl(phone: string | null | undefined, name: string): string | null {
  const n = toWhatsAppNumber(phone);
  if (!n) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(`Bonjour ${name.trim()},`)}`;
}

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** "à l’instant", "il y a 5 min", "il y a 3 h", "hier", then a date. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const s = Math.max(0, Math.round((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return "à l’instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const days = Math.floor(s / 86400);
  if (days === 1) return "hier";
  if (days < 7) return `il y a ${days} jours`;
  return dateFmt.format(d);
}

export function fullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${dateFmt.format(d)} à ${timeFmt.format(d)}`;
}

/** Plural helper for French labels: plural(2, "voyageur") = "2 voyageurs". */
export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n > 1 ? many : word}`;
}
