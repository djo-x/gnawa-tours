export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  night?: string | null;
  image?: string | null;
}

export interface ProgramFact {
  label: string;
  value: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export type Difficulty = "easy" | "moderate" | "challenging" | "expert";

export interface Program {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration: string;
  start_date: string | null;
  end_date: string | null;
  price_eur: number | null;
  price_dzd: number | null;
  difficulty: Difficulty;
  highlights: string[];
  itinerary: ItineraryDay[];
  gallery_urls: string[];
  cover_image: string | null;
  facts: ProgramFact[];
  notice: string | null;
  included: string[];
  packing: string[];
  faq: FaqItem[];
  latitude: number | null;
  longitude: number | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}
