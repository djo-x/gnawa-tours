import { clickName, send, setStatsOptOut, statsBlocked } from "@/lib/track";

function el(html: string): Element {
  document.body.innerHTML = html;
  return document.body.querySelector("[data-target]") ?? document.body.firstElementChild!;
}

describe("browser tracker", () => {
  const beacon = jest.fn(() => true);
  beforeEach(() => {
    beacon.mockClear();
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    Object.defineProperty(navigator, "doNotTrack", { value: null, configurable: true });
    localStorage.clear();
  });

  it("names tagged elements and contact links, and ignores the rest", () => {
    expect(clickName(el('<a data-track="book_nav" href="#reserver"><span data-target>Réserver</span></a>'))).toBe("book_nav");
    expect(clickName(el('<a href="https://wa.me/213000"><b data-target>WA</b></a>'))).toBe("whatsapp");
    expect(clickName(el('<a href="mailto:a@b.c">mail</a>'))).toBe("email");
    expect(clickName(el('<a href="https://www.instagram.com/x">ig</a>'))).toBe("instagram");
    expect(clickName(el('<a href="https://www.example.org/page">x</a>'))).toBe("out:example.org");
    expect(clickName(el('<a href="/voyages/x">trip</a>'))).toBeNull();
    expect(clickName(el("<p>text</p>"))).toBeNull();
  });

  it("sends with sendBeacon", () => {
    send({ t: "pageview", p: "/" });
    expect(beacon).toHaveBeenCalledWith("/api/track", expect.any(Blob));
  });

  it("sends nothing after the visitor opts out, and again after opting back in", () => {
    setStatsOptOut(true);
    expect(statsBlocked()).toBe(true);
    send({ t: "pageview", p: "/" });
    expect(beacon).not.toHaveBeenCalled();
    setStatsOptOut(false);
    send({ t: "pageview", p: "/" });
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it("respects Do Not Track", () => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    send({ t: "pageview", p: "/" });
    expect(beacon).not.toHaveBeenCalled();
  });
});

describe("tracker failures", () => {
  it("never throws, even when the network calls do", () => {
    Object.defineProperty(navigator, "sendBeacon", { value: undefined, configurable: true });
    const fetchBefore = global.fetch;
    global.fetch = jest.fn(() => {
      throw new Error("offline");
    });
    expect(() => send({ t: "click", p: "/", n: "booking_submit" })).not.toThrow();
    global.fetch = fetchBefore;
  });
});
