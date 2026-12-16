"use client";

import { useState } from "react";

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
        <svg key={i} width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </div>
  );
}

/** One review at a time, chosen by name. */
export function Reviews({ reviews }: { reviews: Review[] }) {
  const [at, setAt] = useState(0);
  return (
    <>
      <div className="q" aria-live="polite">
        {reviews.map((q, i) => (
          <figure key={i} className={i === at ? "on" : ""} aria-hidden={i !== at}>
            <Stars n={q.rating} />
            <blockquote>{q.text}</blockquote>
          </figure>
        ))}
      </div>
      <div className="who" role="group" aria-label="Choisir un avis">
        {reviews.map((q, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            <b>{q.name}</b>
            {q.location}
          </button>
        ))}
      </div>
    </>
  );
}
