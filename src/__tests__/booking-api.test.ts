/**
 * @jest-environment node
 */

// A fake Supabase query builder that records what the route asks for.
const select = jest.fn();
const single = jest.fn();
let insertResult: { error: { message: string } | null } = { error: null };
const insert = jest.fn(() => {
  const builder = {
    select: (...a: unknown[]) => {
      select(...a);
      return builder;
    },
    single: (...a: unknown[]) => {
      single(...a);
      return builder;
    },
    then: (resolve: (v: unknown) => unknown) => resolve(insertResult),
  };
  return builder;
});
const from = jest.fn(() => ({ insert }));

jest.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from }),
}));

import { POST } from "@/app/api/bookings/route";

const originalEnv = process.env;
beforeEach(() => {
  process.env = { ...originalEnv, NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" };
  insertResult = { error: null };
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  process.env = originalEnv;
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    })
  );

const valid = {
  full_name: "Amina Benali",
  phone: "0550 12 34 56",
  program_id: "00000000-0000-4000-8000-000000000001",
  group_size: 3,
  message: "Fin février",
};

describe("POST /api/bookings", () => {
  it("saves a booking without email", async () => {
    const res = await post(valid, { "x-vercel-ip-country": "DZ" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(from).toHaveBeenCalledWith("bookings");
    expect(insert).toHaveBeenCalledWith({
      full_name: "Amina Benali",
      email: null,
      phone: "0550 12 34 56",
      program_id: valid.program_id,
      group_size: 3,
      message: "Fin février",
      origin_country: "DZ",
      status: "new",
    });
  });

  it("does not ask for the row back after the insert (visitors cannot read bookings)", async () => {
    await post(valid);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(select).not.toHaveBeenCalled();
    expect(single).not.toHaveBeenCalled();
  });

  it("takes the origin country from the request headers, not from the browser", async () => {
    await post({ ...valid, origin_country: "FR" }, { "cf-ipcountry": "CA" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ origin_country: "CA" }));
    insert.mockClear();
    await post({ ...valid, origin_country: "FR" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ origin_country: "INTL" }));
  });

  it("accepts no trip chosen", async () => {
    const res = await post({ ...valid, program_id: "" });
    expect(res.status).toBe(200);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ program_id: null }));
  });

  it.each([
    ["a short name", { full_name: "A" }],
    ["an incomplete phone", { phone: "0550 12" }],
    ["a trip id that is not a uuid", { program_id: "1; drop table" }],
    ["more than 20 travellers", { group_size: 25 }],
    ["a name too long", { full_name: "x".repeat(500) }],
    ["a period too long", { message: "x".repeat(1000) }],
  ])("refuses %s", async (_, patch) => {
    const res = await post({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeDefined();
    expect(insert).not.toHaveBeenCalled();
  });

  it("silently drops bots that fill the hidden field", async () => {
    const res = await post({ ...valid, website: "http://spam.example" });
    expect(res.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
  });

  it("returns a generic error, never the database message", async () => {
    insertResult = { error: { message: 'new row violates row-level security policy for table "bookings"' } };
    const res = await post(valid);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Votre demande n’a pas pu être enregistrée.");
    expect(JSON.stringify(body)).not.toMatch(/row-level|bookings/);
  });

  it("refuses a body that is not JSON", async () => {
    const res = await POST(new Request("http://localhost/api/bookings", { method: "POST", body: "nope" }));
    expect(res.status).toBe(400);
  });
});

describe("bookings route source", () => {
  it("never chains .select() after .insert()", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const src = readFileSync(require.resolve("@/app/api/bookings/route"), "utf8");
    expect(src).toMatch(/\.insert\(/);
    expect(src).not.toMatch(/\.insert\([^;]*?\)\s*\.select\(/s);
  });
});
