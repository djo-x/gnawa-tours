// Programme form schema, shared by the admin actions and the tests.
import { z } from "zod";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null));
const price = z
  .union([z.null(), z.literal(""), z.coerce.number().min(0, "Le prix ne peut pas être négatif.")])
  .optional()
  .transform((v) => (v === "" || v === undefined || v === null || v === 0 ? null : v));
const coord = (min: number, max: number) =>
  z
    .union([z.null(), z.literal(""), z.coerce.number().min(min).max(max)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v));

const daySchema = z.object({
  day: z.coerce.number().int().min(1),
  title: z.string().max(200),
  description: z.string().max(4000).default(""),
  night: optionalText(300),
  image: optionalText(1000),
});

export const programSchema = z.object({
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(200),
  slug: z.string().trim().regex(SLUG, "Identifiant : lettres minuscules, chiffres et tirets seulement."),
  description: z.string().max(10000).optional().default(""),
  duration: z.string().trim().min(1, "La durée est obligatoire.").max(100),
  start_date: z.string().nullable().optional().default(null),
  end_date: z.string().nullable().optional().default(null),
  price_eur: price,
  price_dzd: price,
  difficulty: z.enum(["easy", "moderate", "challenging", "expert"]),
  highlights: z.array(z.string().max(300)).default([]),
  itinerary: z.array(daySchema).default([]),
  gallery_urls: z.array(z.string().max(1000)).default([]),
  cover_image: z.string().max(1000).optional().default(""),
  facts: z
    .array(z.object({ label: z.string().max(100), value: z.string().max(300) }))
    .default([]),
  notice: optionalText(2000),
  included: z.array(z.string().max(500)).default([]),
  packing: z.array(z.string().max(500)).default([]),
  faq: z.array(z.object({ q: z.string().max(500), a: z.string().max(4000) })).default([]),
  latitude: coord(-90, 90),
  longitude: coord(-180, 180),
  display_order: z.coerce.number().default(0),
  is_published: z.boolean().default(false),
});

export type ProgramInput = z.input<typeof programSchema>;

const clean = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);

/** Tidy what the form sends: drop empty rows, renumber days, keep night and image. */
export function normalizeProgramInput(data: z.output<typeof programSchema>) {
  return {
    ...data,
    highlights: clean(data.highlights),
    included: clean(data.included),
    packing: clean(data.packing),
    gallery_urls: clean(data.gallery_urls),
    facts: data.facts
      .map((f) => ({ label: f.label.trim(), value: f.value.trim() }))
      .filter((f) => f.label || f.value),
    faq: data.faq.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q),
    itinerary: data.itinerary
      .filter((d) => d.title.trim() || d.description.trim())
      .map((d, i) => ({
        day: i + 1,
        title: d.title.trim(),
        description: d.description
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .join("\n"),
        night: d.night,
        image: d.image,
      })),
    cover_image: data.cover_image?.trim() || null,
    start_date: data.start_date || null,
    end_date: data.end_date || null,
  };
}

