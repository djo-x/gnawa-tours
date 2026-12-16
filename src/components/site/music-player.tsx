"use client";

import { useRef, useState } from "react";

/** Ambient music: one small square button. Never autoplays; the visitor starts it. */
export function MusicPlayer({ tracks }: { tracks: string[] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  if (tracks.length === 0) return null;

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.volume = 0.25;
      try {
        await a.play();
      } catch {
        setPlaying(false);
      }
    } else {
      a.pause();
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={tracks[index]}
        preload="none"
        loop={tracks.length === 1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          if (tracks.length > 1) {
            setIndex((i) => (i + 1) % tracks.length);
            requestAnimationFrame(() => void audioRef.current?.play().catch(() => setPlaying(false)));
          }
        }}
      />
      <button
        type="button"
        className="music"
        aria-pressed={playing}
        aria-label={playing ? "Couper la musique" : "Écouter la musique"}
        onClick={() => void toggle()}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {playing ? (
            <path d="M8 5v14M16 5v14" />
          ) : (
            <>
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </>
          )}
        </svg>
      </button>
    </>
  );
}
