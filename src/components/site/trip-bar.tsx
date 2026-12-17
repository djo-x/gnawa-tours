"use client";

import { useEffect, useState } from "react";

/** Mobile bar on trip pages: price and "Demander". Hidden while the form is on screen. */
export function TripBar({ price, duration }: { price: string; duration: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    // The booking block, not the <form>: the form is replaced by "Votre message est prêt".
    const block = document.querySelector("#reserver .book");
    if (!block || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0 });
    io.observe(block);
    return () => io.disconnect();
  }, []);
  return (
    <div className="bar" hidden={hidden}>
      <span>
        <b>{price}</b>
        <br />
        {duration}
      </span>
      <a className="btn" href="#reserver" data-track="book_tripbar">
        Demander
      </a>
    </div>
  );
}
