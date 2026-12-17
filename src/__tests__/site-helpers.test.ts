/**
 * @jest-environment node
 */
import {
  buildWhatsAppMessage,
  durationFromDates,
  formatDates,
  publicProgram,
  todayIso,
  formatPrice,
  leadLine,
  slugify,
  toWhatsAppNumber,
  validateBooking,
  whatsappUrl,
} from "@/lib/site";
import { csvCell, toCsv } from "@/lib/csv";

describe("WhatsApp message", () => {
  it("lists the trip, travellers, period and phone", () => {
    const text = buildWhatsAppMessage({
      siteName: "Gnaoua Tours",
      name: "  Amina ",
      program: { title: "Ihrir", duration: "5 jours / 4 nuits" },
      groupSize: 3,
      period: "Fin février",
      phone: "0550 12 34 56",
    });
    expect(text).toBe(
      [
        "Bonjour Gnaoua Tours !",
        "Je suis Amina.",
        "Voyage : Ihrir, 5 jours / 4 nuits",
        "Voyageurs : 3",
        "Période : Fin février",
        "Téléphone : 0550 12 34 56",
      ].join("\n")
    );
  });

  it("falls back when no trip or period is chosen", () => {
    const text = buildWhatsAppMessage({ siteName: "Gnaoua Tours", name: "Ali", program: null, groupSize: 2, period: " ", phone: "0661223344" });
    expect(text).toContain("Voyage : à choisir ensemble");
    expect(text).toContain("Période : à définir");
  });

  it("builds a wa.me link with digits only and an encoded text", () => {
    expect(whatsappUrl("+213 796 65 52 62", "Bonjour & merci")).toBe(
      "https://wa.me/213796655262?text=Bonjour%20%26%20merci"
    );
  });
});

describe("phone formatting for WhatsApp", () => {
  it.each([
    ["0550 12 34 56", "213550123456"],
    ["06.61.22.33.44", "213661223344"],
    ["+213 550 12 34 56", "213550123456"],
    ["00213550123456", "213550123456"],
    ["550123456", "213550123456"],
    ["+33 6 12 34 56 78", "33612345678"],
    ["", ""],
    [null, ""],
  ])("%s -> %s", (input, out) => {
    expect(toWhatsAppNumber(input)).toBe(out);
  });
});

describe("booking validation", () => {
  it("asks for a name first, then a full phone number", () => {
    expect(validateBooking({ full_name: "A", phone: "0550123456" })).toEqual({ field: "full_name", message: "Indiquez votre nom." });
    expect(validateBooking({ full_name: "Ali", phone: "0550 12" })).toEqual({
      field: "phone",
      message: "Indiquez un numéro de téléphone complet.",
    });
    expect(validateBooking({ full_name: "Ali", phone: "0550 12 34 56" })).toBeNull();
  });
});

describe("price and date fallbacks", () => {
  const nbsp = (s: string) => s.replace(/[  ]/g, " ");

  it("shows the price of the visitor's region", () => {
    expect(nbsp(formatPrice({ price_eur: 1200, price_dzd: 180000 }, "INTL"))).toBe("1 200 €");
    expect(nbsp(formatPrice({ price_eur: 1200, price_dzd: 180000 }, "DZ"))).toMatch(/^180 000 DZD$/);
  });

  it("shows Prix sur demande when the price is empty or 0", () => {
    expect(formatPrice({ price_eur: null, price_dzd: null }, "INTL")).toBe("Prix sur demande");
    expect(formatPrice({ price_eur: 0, price_dzd: 0 }, "DZ")).toBe("Prix sur demande");
    expect(formatPrice({ price_eur: 900, price_dzd: null }, "DZ")).toBe("Prix sur demande");
  });

  it("shows Dates sur demande without a start date", () => {
    expect(formatDates({ start_date: null, end_date: "2027-02-20" })).toBe("Dates sur demande");
  });

  it("formats a date range in French without repeating the month or year", () => {
    expect(nbsp(formatDates({ start_date: "2027-01-24", end_date: "2027-01-31" }))).toBe("24 – 31 janv. 2027");
    expect(nbsp(formatDates({ start_date: "2027-01-28", end_date: "2027-02-03" }))).toBe("28 janv. – 3 févr. 2027");
    expect(nbsp(formatDates({ start_date: "2026-12-28", end_date: "2027-01-03" }))).toBe("28 déc. 2026 – 3 janv. 2027");
    expect(nbsp(formatDates({ start_date: "2027-02-14", end_date: null }))).toBe("14 févr. 2027");
    expect(nbsp(formatDates({ start_date: "2027-02-14", end_date: "2027-02-10" }))).toBe("14 févr. 2027");
  });

  it("works out the duration from the dates", () => {
    expect(durationFromDates({ start_date: "2027-01-24", end_date: "2027-01-31" })).toBe("8 jours / 7 nuits");
    expect(durationFromDates({ start_date: "2027-01-24", end_date: "2027-01-25" })).toBe("2 jours / 1 nuit");
    expect(durationFromDates({ start_date: "2027-01-24", end_date: "2027-01-24" })).toBe("1 jour");
    expect(durationFromDates({ start_date: "2027-03-27", end_date: "2027-04-02" })).toBe("7 jours / 6 nuits");
    expect(durationFromDates({ start_date: "2027-01-24", end_date: null })).toBeNull();
    expect(durationFromDates({ start_date: "2027-01-24", end_date: "2027-01-20" })).toBeNull();
  });

  it("shows upcoming dates with a matching duration, and drops past ones", () => {
    const trip = { start_date: "2027-01-24", end_date: "2027-01-31", duration: "6 jours / 5 nuits" };
    expect(publicProgram(trip, "2026-12-17")).toEqual({ ...trip, duration: "8 jours / 7 nuits" });
    expect(publicProgram(trip, "2027-01-24").duration).toBe("8 jours / 7 nuits");
    expect(publicProgram(trip, "2027-01-25")).toEqual({ start_date: null, end_date: null, duration: "6 jours / 5 nuits" });
    const noDates = { start_date: null, end_date: null, duration: "5 jours / 4 nuits" };
    expect(publicProgram(noDates, "2026-12-17")).toBe(noDates);
  });

  it("takes today in Algeria and France, an hour ahead of UTC", () => {
    expect(todayIso(new Date("2026-12-17T22:59:00Z"))).toBe("2026-12-17");
    expect(todayIso(new Date("2026-12-17T23:30:00Z"))).toBe("2026-12-18");
  });

  it("uses the first line of a description as the lead", () => {
    expect(leadLine("\nPremière ligne.\nSuite")).toBe("Première ligne.");
    expect(leadLine(null)).toBe("");
  });
});

describe("slugify", () => {
  it.each([
    ["Séfar", "sefar"],
    ["Tadrart Rouge", "tadrart-rouge"],
    ["L’oasis d’Ihrir", "l-oasis-d-ihrir"],
    ["  Œuvre & Cœur  ", "oeuvre-coeur"],
  ])("%s -> %s", (input, out) => expect(slugify(input)).toBe(out));
});

describe("CSV export", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('Fin mars, "vers" le 20\nmerci')).toBe('"Fin mars, ""vers"" le 20\nmerci"');
  });

  it("neutralises values a spreadsheet would run as formulas", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+213550")).toBe("\"'+213550\"");
    expect(csvCell("-1")).toBe("\"'-1\"");
    expect(csvCell("@cmd")).toBe("\"'@cmd\"");
    expect(csvCell(null)).toBe('""');
  });

  it("keeps one row per line", () => {
    const csv = toCsv([
      ["Nom", "Période"],
      ["Ali", "Fin mars, vers le 20"],
    ]);
    expect(csv.replace("﻿", "").split("\r\n")).toEqual(['"Nom","Période"', '"Ali","Fin mars, vers le 20"']);
  });
});

describe("site address", () => {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = env;
  });

  it("ignores spaces and trailing slashes pasted into the setting", async () => {
    const { siteUrl, absoluteUrl } = await import("@/lib/site");
    process.env.NEXT_PUBLIC_SITE_URL = "  https://gnaoua.tours/ ";
    expect(siteUrl()).toBe("https://gnaoua.tours");
    expect(absoluteUrl("/voyages/ihrir")).toBe("https://gnaoua.tours/voyages/ihrir");
  });

  it("falls back to the real domain", async () => {
    const { siteUrl } = await import("@/lib/site");
    process.env.NEXT_PUBLIC_SITE_URL = "";
    expect(siteUrl()).toBe("https://gnaoua.tours");
  });
});
