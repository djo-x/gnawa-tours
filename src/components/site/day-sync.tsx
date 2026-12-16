"use client";

import { useEffect, useRef } from "react";

/**
 * Desktop "Jour par jour": the sticky photo on the left follows the day being read.
 * Renders nothing; it only switches the "on" class of the photos already on the page.
 */
export function DaySync() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const section = ref.current?.closest(".days");
    const photos = section?.querySelector<HTMLElement>(".d-im");
    if (!section || !photos) return;
    const days = Array.from(section.querySelectorAll<HTMLElement>(".day"));
    let wait = 0;
    const frame = () => {
      wait = 0;
      if (!photos.offsetHeight) return; // hidden on mobile: each day shows its own photo
      let n = 0;
      days.forEach((d, i) => {
        if (d.getBoundingClientRect().top < window.innerHeight * 0.55) n = i;
      });
      Array.from(photos.children).forEach((img, i) => img.classList.toggle("on", i === n));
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
    };
  }, []);
  return <span ref={ref} hidden />;
}
