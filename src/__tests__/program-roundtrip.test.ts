import defaults from "@/lib/default-content.json";
import { toFormState, toPayload } from "@/components/admin/program-form";
import { normalizeProgramInput, programSchema } from "@/lib/program-schema";
import { normalizeProgram } from "@/lib/content";
import type { Program } from "@/types/program";

jest.mock("@/app/admin/actions/programs", () => ({ createProgram: jest.fn(), updateProgram: jest.fn() }));

const original = normalizeProgram(defaults.programs[0] as unknown as Record<string, unknown>);

/** What the admin form saves, as Postgres would store and return it. */
function saveAndReload(form: ReturnType<typeof toFormState>): Program {
  const row = normalizeProgramInput(programSchema.parse(toPayload(form)));
  const stored = JSON.parse(JSON.stringify({ ...row, id: original.id, created_at: "", updated_at: "" }));
  return normalizeProgram(stored);
}

describe("programme saved from the admin and read back by the site", () => {
  it("keeps day photos, nights and every list intact", () => {
    const reloaded = saveAndReload(toFormState(original));
    expect(original.itinerary).toHaveLength(6);
    expect(reloaded.itinerary).toEqual(original.itinerary);
    expect(reloaded.itinerary.every((d) => d.image && d.night)).toBe(true);
    expect(reloaded.facts).toEqual(original.facts);
    expect(reloaded.included).toEqual(original.included);
    expect(reloaded.packing).toEqual(original.packing);
    expect(reloaded.faq).toEqual(original.faq);
    expect(reloaded.highlights).toEqual(original.highlights);
    expect(reloaded.gallery_urls).toEqual(original.gallery_urls);
    expect(reloaded.latitude).toBe(original.latitude);
    expect(reloaded.longitude).toBe(original.longitude);
    expect(reloaded.notice).toBe(original.notice);
    expect(reloaded.price_eur).toBeNull();
    expect(reloaded.price_dzd).toBeNull();
  });

  it("renumbers days after a move and keeps each day's photo with its day", () => {
    const form = toFormState(original);
    const [d1, d2, ...rest] = form.itinerary;
    form.itinerary = [d2, d1, ...rest];
    const reloaded = saveAndReload(form);
    expect(reloaded.itinerary.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(reloaded.itinerary[0].title).toBe(original.itinerary[1].title);
    expect(reloaded.itinerary[0].image).toBe(original.itinerary[1].image);
    expect(reloaded.itinerary[0].night).toBe(original.itinerary[1].night);
  });

  it("saves a removed day photo and an empty night as null", () => {
    const form = toFormState(original);
    form.itinerary[2] = { ...form.itinerary[2], image: "", night: "  " };
    const reloaded = saveAndReload(form);
    expect(reloaded.itinerary[2].image).toBeNull();
    expect(reloaded.itinerary[2].night).toBeNull();
  });

  it("saves empty prices as null (Prix sur demande) and keeps real ones", () => {
    const form = toFormState(original);
    form.price_eur = "1450";
    form.price_dzd = "";
    const reloaded = saveAndReload(form);
    expect(reloaded.price_eur).toBe(1450);
    expect(reloaded.price_dzd).toBeNull();
  });

  it("drops empty list rows and trims", () => {
    const form = toFormState(original);
    form.included = ["  Vol  ", "", "Repas"];
    form.faq = [{ q: "", a: "orpheline" }, { q: "Question ?", a: "Réponse" }];
    const reloaded = saveAndReload(form);
    expect(reloaded.included).toEqual(["Vol", "Repas"]);
    expect(reloaded.faq).toEqual([{ q: "Question ?", a: "Réponse" }]);
  });

  it("refuses a slug with accents or spaces", () => {
    const form = toFormState(original);
    form.slug = "Séfar 2";
    expect(programSchema.safeParse(toPayload(form)).success).toBe(false);
  });

  it("opens an old row without the new fields", () => {
    const old = { id: "x", title: "Ancien", slug: "ancien", duration: "3 jours", difficulty: "easy", itinerary: [{ day: 1, title: "J1", description: "a" }] };
    const form = toFormState(old as unknown as Program);
    expect(form.included).toEqual([]);
    expect(form.itinerary[0]).toEqual({ title: "J1", description: "a", night: "", image: "" });
    const p = normalizeProgram(old);
    expect(p.facts).toEqual([]);
    expect(p.faq).toEqual([]);
    expect(p.packing).toEqual([]);
    expect(p.itinerary[0]).toEqual({ day: 1, title: "J1", description: "a", night: null, image: null });
    expect(p.latitude).toBeNull();
  });
});
