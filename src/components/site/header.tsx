"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface NavLink {
  href: string;
  label: string;
}

interface HeaderProps {
  siteName: string;
  logo: ReactNode;
  brandHref: string;
  links: NavLink[];
  bookHref: string;
  /** On a trip page: the trip's own links, shown once the page is scrolled. */
  tripLinks?: NavLink[] | null;
}

/**
 * Header: transparent over the hero, dark after 40px. A small sun slides along its
 * bottom line with the page progress and turns into a moon after 86%.
 * State classes (down, moon, menu, on-trip) live on the .site wrapper, as in the mockup.
 */
export function Header({ siteName, logo, brandHref, links, bookHref, tripLinks }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const sunRef = useRef<HTMLElement>(null);
  const isTrip = Boolean(tripLinks);

  useEffect(() => {
    const site = headerRef.current?.closest(".site");
    if (!site) return;
    site.classList.toggle("on-trip", isTrip);
    let wait = 0;
    const frame = () => {
      wait = 0;
      const doc = document.documentElement;
      const y = window.scrollY;
      const k = Math.min(1, y / Math.max(1, doc.scrollHeight - window.innerHeight));
      site.classList.toggle("down", y > 40);
      site.classList.toggle("moon", k > 0.86);
      if (sunRef.current) sunRef.current.style.transform = `translateX(${k * (doc.clientWidth - 13)}px)`;
    };
    const onScroll = () => {
      if (!wait) wait = requestAnimationFrame(frame);
    };
    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (wait) cancelAnimationFrame(wait);
      site.classList.remove("on-trip", "down", "moon", "menu");
    };
  }, [isTrip]);

  useEffect(() => {
    const site = headerRef.current?.closest(".site");
    site?.classList.toggle("menu", open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className="nav" ref={headerRef}>
        <a className="brand" href={brandHref}>
          {logo}
          <span>{siteName}</span>
        </a>
        <nav className="n1" aria-label="Menu principal">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        {tripLinks ? (
          <nav className="n2" aria-label="Dans ce voyage">
            {tripLinks.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
        ) : null}
        <a className="btn res" href={bookHref} data-track="book_nav">
          Réserver
        </a>
        <button
          ref={burgerRef}
          className="burger n1"
          type="button"
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label="Menu"
          onClick={() => setOpen((o) => !o)}
        >
          <i />
          <i />
        </button>
        <div className="sunl" aria-hidden="true">
          <i ref={sunRef} />
        </div>
      </header>
      <nav className="drawer" id="menu-mobile" aria-label="Menu">
        {links.map((l) => (
          <a key={l.href} href={l.href} onClick={close}>
            {l.label}
          </a>
        ))}
        <a className="btn" href={bookHref} onClick={close} data-track="book_menu">
          Réserver
        </a>
      </nav>
    </>
  );
}
