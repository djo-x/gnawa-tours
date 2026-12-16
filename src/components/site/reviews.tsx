"use client";

import { useEffect, useRef, useState } from "react";

export interface Review {
  name: string;
  location: string;
  text: string;
  rating: number;
}

const STAR =
  "M12 2l3.100 6.300 6.900 1-5 4.900 1.200 6.800-6.200-3.200L5.800 21 7 14.200 2 9.300l6.900-1z";

function Stars({ n }: { n: number }) {
  const count = Math.min(5, Math.max(1, Math.round(n || 5)));
  return (
    <div className="stars" role="img" aria-label={`${count} sur 5`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </div>
  );
}

/** Keeps ! ? : ; » on the same line as the word before, as French typography does. */
export function frenchSpacing(text: string): string {
  return text.replace(/ +([!?:;»])/g, "\u202f$1").replace(/(«) +/g, "$1\u202f");
}

/** One review: clamped to a few lines, with "Lire la suite" only when the text is cut. */
function Item({ q }: { q: Review }) {
  const ref = useRef<HTMLQuoteElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setCut(el.scrollHeight > el.clientHeight + 2);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <li>
      <Stars n={q.rating} />
      <blockquote ref={ref} className={open ? "open" : undefined}>
        {frenchSpacing(q.text)}
      </blockquote>
      {cut || open ? (
        <button type="button" className="more ln" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Réduire" : "Lire la suite"}
        </button>
      ) : null}
      <p className="by">
        <b>{q.name}</b>
        {q.location ? <span>{q.location}</span> : null}
      </p>
    </li>
  );
}

const ARROW = "M5 12h14M13 6l6 6-6 6";

/** All reviews in a row that scrolls sideways: three at a time on a computer, one and a bit on a phone. */
export function Reviews({ reviews }: { reviews: Review[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () =>
      setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro?.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = row.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || "0");
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const scrolls = !(edge.start && edge.end);

  return (
    <div className="rv">
      <ul ref={row} className="rv-row" aria-label="Avis de nos voyageurs" tabIndex={scrolls ? 0 : -1}>
        {reviews.map((q, i) => (
          <Item key={i} q={q} />
        ))}
      </ul>
      {scrolls ? (
        <div className="rv-nav">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label="Avis précédents">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" style={{ transform: "scaleX(-1)" }}>
              <path d={ARROW} />
            </svg>
          </button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label="Avis suivants">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d={ARROW} />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}
