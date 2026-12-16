"use client";

import { useEffect, useState } from "react";

/** Mobile bar on trip pages: price and "Demander". Hidden while the form is on screen. */
export function TripBar({ price, duration }: { price: string; duration: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const form = document.querySelector("#reserver form");
    if (!form || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0 });
    io.observe(form);
    return () => io.disconnect();
  }, []);
  return (
    <div className="bar" hidden={hidden}>
      <span>
        <b>{price}</b>
        <br />
        {duration}
      </span>
      <a className="btn" href="#reserver">
        Demander
      </a>
    </div>
  );
}
