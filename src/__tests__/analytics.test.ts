/**
 * @jest-environment node
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const rpc = jest.fn(async (..._args: unknown[]) => ({ error: null }));
jest.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));

import {
  buildEvent,
  cleanPath,
  clientKey,
  deviceClass,
  isAdminRequest,
  isBot,
  parseBrowser,
  parseOs,
  referrerDomain,
  utm,
} from "@/lib/analytics";
import { delta, fillDays, periodRange } from "@/lib/analytics-view";
import { POST } from "@/app/api/track/route";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://gnaoua.tours/api/track", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "user-agent": IPHONE, host: "gnaoua.tours", "x-forwarded-for": "203.0.113.7, 10.0.0.1", ...headers },
  });
}

describe("analytics helpers", () => {
  it("recognises bots and empty user agents", () => {
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("facebookexternalhit/1.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot(IPHONE)).toBe(false);
  });

  it("reduces a user agent to browser and system", () => {
    expect([parseBrowser(IPHONE), parseOs(IPHONE)]).toEqual(["Safari", "iOS"]);
    expect([parseBrowser(WINDOWS_CHROME), parseOs(WINDOWS_CHROME)]).toEqual(["Chrome", "Windows"]);
  });

  it("classes devices by viewport width first", () => {
    expect(deviceClass(390, WINDOWS_CHROME)).toBe("mobile");
    expect(deviceClass(900, IPHONE)).toBe("tablet");
    expect(deviceClass(1440, IPHONE)).toBe("desktop");
    expect(deviceClass(undefined, IPHONE)).toBe("mobile");
  });

  it("keeps only the path, never the query string", () => {
    expect(cleanPath("/voyages/tadrart?email=a@b.c#x")).toBe("/voyages/tadrart");
    expect(cleanPath("javascript:alert(1)")).toBe("/");
  });

  it("keeps only the referrer domain and drops the site itself", () => {
    expect(referrerDomain("https://l.instagram.com/?u=secret", "gnaoua.tours")).toBe("instagram.com");
    expect(referrerDomain("https://www.google.fr/search?q=sahara", "gnaoua.tours")).toBe("google.fr");
    expect(referrerDomain("https://gnaoua.tours/voyages/x", "gnaoua.tours")).toBeNull();
    expect(referrerDomain("not a url", "gnaoua.tours")).toBeNull();
  });

  it("reads utm tags", () => {
    expect(utm("?utm_source=Instagram&utm_campaign=hiver")).toEqual({ utm_source: "instagram", utm_medium: undefined, utm_campaign: "hiver" });
  });

  it("turns IP and browser into a fixed-length one-way key", () => {
    const k = clientKey("203.0.113.7", IPHONE, "gnaoua.tours");
    expect(k).toMatch(/^[0-9a-f]{64}$/);
    expect(k).not.toContain("203");
    expect(clientKey("203.0.113.8", IPHONE, "gnaoua.tours")).not.toBe(k);
  });

  it("spots a logged-in admin from the Supabase cookie", () => {
    expect(isAdminRequest("a=1; sb-abcd-auth-token=xyz")).toBe(true);
    expect(isAdminRequest("a=1")).toBe(false);
    expect(isAdminRequest(null)).toBe(false);
  });

  it("builds a row with geo from headers and no IP or user agent", () => {
    const headers = new Headers({
      "user-agent": IPHONE,
      host: "gnaoua.tours",
      "x-vercel-ip-country": "DZ",
      "x-vercel-ip-city": "Alger%20Centre",
      "x-forwarded-for": "203.0.113.7",
    });
    const row = buildEvent({ t: "pageview", p: "/", r: "https://www.facebook.com/", w: 390, l: "fr-FR" }, headers);
    expect(row).toMatchObject({ type: "pageview", path: "/", referrer: "facebook.com", country: "DZ", city: "Alger Centre", device: "mobile", browser: "Safari", os: "iOS", lang: "fr" });
    expect(JSON.stringify(row)).not.toMatch(/203\.0\.113|Mozilla/);
  });

  it("rounds scroll depth to quarters and caps time on page", () => {
    const row = buildEvent({ t: "engagement", p: "/", s: 99999, d: 62 }, new Headers({ "user-agent": IPHONE }));
    expect(row).toMatchObject({ seconds: 1800, scroll: 50 });
  });
});

describe("POST /api/track", () => {
  const env = { ...process.env };
  beforeEach(() => {
    rpc.mockClear();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  });
  afterAll(() => {
    process.env = env;
  });

  it("records a page view through analytics_track", async () => {
    const res = await POST(req({ t: "pageview", p: "/voyages/tadrart", w: 390, l: "fr" }));
    expect(res.status).toBe(204);
    expect(rpc).toHaveBeenCalledTimes(1);
    const [fn, args] = rpc.mock.calls[0] as unknown as [string, { e: Record<string, unknown>; client_key: string }];
    expect(fn).toBe("analytics_track");
    expect(args.e.path).toBe("/voyages/tadrart");
    expect(args.client_key).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each([
    ["a bot", req({ t: "pageview", p: "/" }, { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" })],
    ["an admin", req({ t: "pageview", p: "/" }, { cookie: "sb-abc-auth-token=1" })],
    ["broken JSON", req("{not json")],
    ["an unknown type", req({ t: "purchase", p: "/" })],
    ["a click name with odd characters", req({ t: "click", p: "/", n: "<script>" })],
    ["an oversized body", req({ t: "pageview", p: "/", r: "x".repeat(3000) })],
  ])("ignores %s", async (_label, request) => {
    const res = await POST(request);
    expect(res.status).toBe(204);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("admin view helpers", () => {
  it("compares with the period just before, same length", () => {
    const now = new Date("2026-12-17T15:00:00Z");
    const r = periodRange("7", now);
    expect(r.since.toISOString()).toBe("2026-12-10T23:00:00.000Z"); // 11 Dec, midnight in Algiers
    expect(r.prevUntil).toEqual(r.since);
    expect(r.since.getTime() - r.prevSince.getTime()).toBe(now.getTime() - r.since.getTime());
    expect(periodRange("nonsense", now).period.key).toBe("30");
  });

  it("fills days without visits with zeros", () => {
    const now = new Date("2026-12-17T15:00:00Z");
    const { since, until } = periodRange("7", now);
    const days = fillDays([{ day: "2026-12-15", visitors: 4, pageviews: 9 }], since, until);
    expect(days).toHaveLength(7);
    expect(days[0].day).toBe("2026-12-11");
    expect(days.at(-1)?.day).toBe("2026-12-17");
    expect(days.find((d) => d.day === "2026-12-15")?.visitors).toBe(4);
  });

  it("shows changes as percentages", () => {
    expect(delta(120, 100)).toEqual({ text: "+20 %", up: true });
    expect(delta(50, 100)).toEqual({ text: "−50 %", up: false });
    expect(delta(5, 0)).toBeNull();
  });
});
