"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { clickName, send } from "@/lib/track";

/**
 * Counts page views, tagged clicks, time on page and scroll depth. Renders nothing.
 * Referrer and utm_* go with the first page view only: later pages are inside the site.
 */
export function Tracker() {
  const pathname = usePathname();
  const first = useRef(true);

  // One page view per page, then time visible and deepest scroll when the visitor leaves it.
  useEffect(() => {
    const path = pathname || "/";
    send({
      t: "pageview",
      p: path,
      w: window.innerWidth,
      l: navigator.language,
      ...(first.current ? { r: document.referrer || undefined, q: location.search || undefined } : {}),
    });
    first.current = false;

    let visibleMs = 0;
    let since = document.visibilityState === "visible" ? performance.now() : 0;
    let depth = 0;
    let sent = false;

    const measureScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      if (pct > depth) depth = Math.min(100, pct);
    };
    const flush = () => {
      if (since) visibleMs += performance.now() - since;
      since = 0;
      if (sent || visibleMs < 1000) return;
      sent = true;
      send({ t: "engagement", p: path, s: Math.round(visibleMs / 1000), d: depth });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else {
        since = performance.now();
        sent = false; // came back: the next exit sends the remaining time
        visibleMs = 0;
      }
    };

    measureScroll();
    window.addEventListener("scroll", measureScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      window.removeEventListener("scroll", measureScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [pathname]);

  // Clicks on tagged elements and on contact links, anywhere on the site.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const name = clickName(e.target as Element | null);
      if (name) send({ t: "click", p: location.pathname, n: name });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
