import type { DynamicSection, LayoutType } from "@/types/section";

/**
 * What the owner picks in the admin. "side" and "reviews" both use the
 * text-left / text-right layouts: reviews are the ones with a quotes list.
 */
export type SectionKind = "centered" | "side" | "grid" | "gallery" | "reviews" | "faq" | "map";

export const KINDS: Record<SectionKind, { label: string; description: string }> = {
  centered: { label: "Texte", description: "Un titre et quelques paragraphes, avec une photo dessous si vous voulez. Comme « Notre histoire »." },
  side: { label: "Texte et grande photo", description: "Le texte d’un côté, une grande photo de l’autre. Comme « Le bivouac »." },
  grid: { label: "Points forts", description: "Quelques blocs courts, chacun avec un titre. Comme « Pourquoi nous »." },
  gallery: { label: "Galerie de photos", description: "Une mosaïque de photos qui s’ouvrent en grand." },
  reviews: { label: "Avis clients", description: "Les témoignages de vos voyageurs, avec leur note." },
  faq: { label: "Questions fréquentes", description: "Des questions qui s’ouvrent au clic pour montrer la réponse." },
  map: { label: "Carte des voyages", description: "La carte de l’Algérie avec le point de chaque voyage, et un texte à côté." },
};

export function kindOf(s: Pick<DynamicSection, "layout_type" | "content">): SectionKind {
  switch (s.layout_type) {
    case "text-left":
    case "text-right":
      return Array.isArray((s.content as Record<string, unknown>)?.quotes) ? "reviews" : "side";
    case "full-bleed":
      return "gallery";
    case "grid":
    case "faq":
    case "map":
    case "centered":
      return s.layout_type;
    default:
      return "centered";
  }
}

/** Layout stored for a kind. For "side", the photo side decides it. */
export function layoutFor(kind: SectionKind, photoLeft = true): LayoutType {
  switch (kind) {
    case "side":
      return photoLeft ? "text-right" : "text-left";
    case "reviews":
      return "text-left";
    case "gallery":
      return "full-bleed";
    default:
      return kind;
  }
}

/** Kinds whose background photo is used by the design (a default is used when empty). */
export const USES_BACKGROUND: SectionKind[] = ["grid", "reviews"];
/** Kinds that show the subtitle line. */
export const SHOWS_SUBTITLE: SectionKind[] = ["centered", "side", "grid", "reviews", "map"];
