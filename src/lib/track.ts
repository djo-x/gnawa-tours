// Audience measurement, browser side. No cookie, no identifier kept in the browser.
// The only thing ever written to the browser is the visitor's own choice to opt out.

const OPT_OUT_KEY = "gt-stats-off";

type Payload = { t: "pageview" | "click" | "engagement"; p: string; n?: string; s?: number; d?: number; r?: string; q?: string; w?: number; l?: string };

/** True when the visitor said no: our switch, Global Privacy Control or Do Not Track. */
export function statsBlocked(): boolean {
  if (typeof window === "undefined") return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl === true || nav.doNotTrack === "1") return true;
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Why statistics are off, for the privacy page: "browser" cannot be undone from the site. */
export function statsState(): "on" | "off" | "browser" {
  if (typeof window === "undefined") return "on";
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl === true || nav.doNotTrack === "1") return "browser";
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "1" ? "off" : "on";
  } catch {
    return "on";
  }
}

export function setStatsOptOut(off: boolean): void {
  try {
    if (off) localStorage.setItem(OPT_OUT_KEY, "1");
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* private mode: nothing we can remember */
  }
}

/** Fire and forget. Never throws: statistics must never get in the way of a visitor. */
export function send(payload: Payload): void {
  try {
    if (statsBlocked()) return;
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) return;
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(
      () => {}
    );
  } catch {
    /* no statistics this time */
  }
}

/** Records a named action, e.g. trackEvent("booking_submit"). Names: letters, digits, _ : - */
export function trackEvent(name: string): void {
  if (typeof window === "undefined") return;
  send({ t: "click", p: location.pathname, n: name });
}

/** Name of a click worth counting: a data-track attribute, else a contact link recognised by its address. */
export function clickName(target: Element | null): string | null {
  const el = target?.closest<HTMLElement>("[data-track], a[href]");
  if (!el) return null;
  if (el.dataset.track) return el.dataset.track;
  const href = el.getAttribute("href") ?? "";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)/i.test(href)) return "whatsapp";
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("tel:")) return "phone";
  if (/instagram\.com/i.test(href)) return "instagram";
  if (/facebook\.com/i.test(href)) return "facebook";
  if (/^https?:\/\//i.test(href)) {
    try {
      const u = new URL(href);
      if (u.host !== location.host) return `out:${u.hostname.replace(/^www\./, "")}`.slice(0, 60).replace(/[^a-z0-9_:.-]/gi, "");
    } catch {
      return null;
    }
  }
  return null;
}
