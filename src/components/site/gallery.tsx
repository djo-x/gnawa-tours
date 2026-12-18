"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Img } from "@/components/site/img";

export interface Shot {
  src: string;
  caption: string;
  /** Description for search engines and screen readers when there is no caption. */
  alt?: string;
}

const icon = (d: string) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

/**
 * Photo mosaic with a lightbox: captions, arrows, keyboard and swipe.
 * With `limit`, only the first photos show until "Voir les N photos".
 */
export function Gallery({ shots, limit }: { shots: Shot[]; limit?: number }) {
  const [expanded, setExpanded] = useState(!limit || shots.length <= limit);
  const [at, setAt] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const mosRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const shown = expanded ? shots : shots.slice(0, limit);

  const go = useCallback(
    (i: number) => setAt(((i % shots.length) + shots.length) % shots.length),
    [shots.length]
  );

  const open = (i: number, el: HTMLElement) => {
    triggerRef.current = el;
    setAt(i);
    dialogRef.current?.showModal();
  };

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => triggerRef.current?.focus();
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  const showAll = () => {
    setExpanded(true);
    // Keep keyboard users in place: focus the first photo that was hidden.
    requestAnimationFrame(() => {
      const next = mosRef.current?.querySelectorAll("button")[limit ?? 0] as HTMLButtonElement | undefined;
      next?.focus();
    });
  };

  const cur = shots[at];

  return (
    <>
      <div className="mos" ref={mosRef}>
        {shown.map((s, i) => (
          <button
            key={`${s.src}-${i}`}
            type="button"
            aria-label={`Agrandir : ${s.caption || s.alt || `photo ${i + 1}`}`}
            onClick={(e) => open(i, e.currentTarget)}
          >
            <Img src={s.src} alt={s.caption || s.alt || ""} sizes="(max-width:700px) 100vw, 60vw" />
            {s.caption ? <span>{s.caption}</span> : null}
          </button>
        ))}
      </div>
      {!expanded ? (
        <button type="button" className="btn all" onClick={showAll}>
          Voir les {shots.length} photos
        </button>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-label="Photo en grand"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(at - 1);
          if (e.key === "ArrowRight") go(at + 1);
        }}
      >
        <div className="lb">
          <div>
            <b>
              {at + 1} sur {shots.length}
            </b>
            <button type="button" aria-label="Fermer" onClick={() => dialogRef.current?.close()}>
              {icon("M6 6l12 12M18 6L6 18")}
            </button>
          </div>
          {cur ? (
            <figure
              className="lbi"
              onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                touchX.current = null;
                if (Math.abs(dx) > 40) go(dx < 0 ? at + 1 : at - 1);
              }}
            >
              <Img key={cur.src} src={cur.src} alt={cur.caption || cur.alt || ""} sizes="100vw" draggable={false} />
            </figure>
          ) : null}
          <div>
            <b>{cur?.caption}</b>
            <span>
              <button type="button" aria-label="Photo précédente" onClick={() => go(at - 1)}>
                {icon("M15 5l-7 7 7 7")}
              </button>
              <button type="button" aria-label="Photo suivante" onClick={() => go(at + 1)}>
                {icon("M9 5l7 7-7 7")}
              </button>
            </span>
          </div>
        </div>
      </dialog>
    </>
  );
}
