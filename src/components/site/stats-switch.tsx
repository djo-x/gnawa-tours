"use client";

import { useState, useSyncExternalStore } from "react";
import { setStatsOptOut, statsState } from "@/lib/track";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Lets a visitor turn the audience statistics off (and back on) for this browser. */
export function StatsSwitch() {
  // Read from the browser only: the server renders nothing here.
  const stored = useSyncExternalStore(subscribe, statsState, () => null);
  const [choice, setChoice] = useState<"on" | "off" | null>(null);
  const state = stored === "browser" ? stored : (choice ?? stored);

  if (state === null) return null;
  if (state === "browser") {
    return (
      <p className="opt" role="status">
        Votre navigateur demande à ne pas être suivi (Global Privacy Control ou Do Not Track) : vos visites ne sont
        déjà pas comptées.
      </p>
    );
  }
  const on = state === "on";
  return (
    <div className="opt">
      <p role="status">{on ? "Vos visites sont comptées, de façon anonyme." : "Vos visites ne sont pas comptées sur ce navigateur."}</p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setStatsOptOut(on);
          setChoice(on ? "off" : "on");
        }}
      >
        {on ? "Ne plus compter mes visites" : "Compter à nouveau mes visites"}
      </button>
    </div>
  );
}
