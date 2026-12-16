/**
 * @jest-environment node
 */
const failing = {
  from: () => {
    const q = {
      select: () => q,
      eq: () => q,
      order: () => Promise.resolve({ data: null, error: { message: "boom" } }),
      limit: () => q,
      maybeSingle: () => Promise.resolve({ data: null, error: { message: "boom" } }),
      then: (r: (v: unknown) => unknown) => r({ data: null, error: { message: "boom" } }),
    };
    return q;
  },
};
jest.mock("@supabase/supabase-js", () => ({ createClient: () => failing }));

const env = process.env;
afterEach(() => {
  process.env = env;
  jest.resetModules();
});

describe("content layer", () => {
  it("uses the default content when Supabase is not configured", async () => {
    process.env = { ...env, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" };
    const { getSiteContent } = await import("@/lib/content");
    const c = await getSiteContent();
    expect(c.programs.map((p) => p.slug)).toEqual(["tadrart-rouge", "ihrir", "sefar"]);
    expect(c.programs.reduce((n, p) => n + p.itinerary.length, 0)).toBe(18);
    expect(c.sections).toHaveLength(7);
  });

  it("never shows sample trips or reviews when Supabase fails", async () => {
    process.env = { ...env, NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" };
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    const { getSiteContent } = await import("@/lib/content");
    const c = await getSiteContent();
    expect(c.programs).toEqual([]);
    expect(c.sections).toEqual([]);
    expect(c.settings.site_name).toBe("Gnaoua Tours");
    expect(log).toHaveBeenCalled();
  });
});
