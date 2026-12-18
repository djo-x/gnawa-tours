"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/track";
import {
  buildWhatsAppMessage,
  validateBooking,
  whatsappUrl,
  type BookingField,
  type Region,
} from "@/lib/site";

export interface BookingProgram {
  id: string;
  title: string;
  duration: string;
  /** The upcoming departure, already formatted, or null when on request. */
  dates?: string | null;
}

interface BookingFormProps {
  programs: BookingProgram[];
  selectedId?: string;
  siteName: string;
  whatsappNumber: string;
  /** DZ shows a local hint ("05, 06 ou 07"), other visitors an international one. */
  region?: Region;
}

const WA_PATHS = (
  <>
    <path d="M3.500 20.500l1.300-4.400a8.600 8.600 0 1 1 3.300 3.200z" />
    <path d="M9 8.700c0 3.400 2.900 6.300 6.300 6.300l.9-1.700-2-1.100-.9.8a5 5 0 0 1-2.200-2.200l.8-.9-1.100-2z" />
  </>
);

export function WhatsAppIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {WA_PATHS}
    </svg>
  );
}

/** Send the request to the admin without waiting: WhatsApp must open in the same click. */
export function saveBooking(payload: Record<string, unknown>): void {
  try {
    fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      /* WhatsApp has the message anyway */
    });
  } catch {
    /* WhatsApp has the message anyway */
  }
}

/** Open WhatsApp in a new window; if the browser blocks it, go there in this tab. */
export function openWhatsApp(url: string): void {
  const w = window.open(url, "_blank");
  if (w) {
    try {
      w.opener = null;
    } catch {
      /* cross-origin already */
    }
  } else {
    window.location.href = url;
  }
}

export function BookingForm({ programs, selectedId = "", siteName, whatsappNumber, region = "DZ" }: BookingFormProps) {
  const [programId, setProgramId] = useState(selectedId);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [size, setSize] = useState(2);
  const [period, setPeriod] = useState("");
  const [error, setError] = useState<{ field: BookingField; message: string } | null>(null);
  const [ready, setReady] = useState<{ text: string; url: string } | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const honeyRef = useRef<HTMLInputElement>(null);
  const readyRef = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const selected = programs.find((p) => p.id === programId) ?? null;

  // Counted once: the visitor began filling the form (for the booking funnel in the admin).
  const onStart = () => {
    if (started.current) return;
    started.current = true;
    trackEvent("booking_start");
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const bad = validateBooking({ full_name: name, phone });
    if (bad) {
      setError(bad);
      (bad.field === "full_name" ? nameRef : phoneRef).current?.focus();
      return;
    }
    const program = selected;
    // Left empty on a trip with a set departure: that departure is the period.
    const when = period.trim() || program?.dates || "";
    const text = buildWhatsAppMessage({
      siteName,
      name,
      program,
      groupSize: size,
      period: when,
      phone,
    });
    const url = whatsappUrl(whatsappNumber, text);
    saveBooking({
      full_name: name.trim(),
      phone: phone.trim(),
      program_id: program ? program.id : "",
      group_size: size,
      message: when,
      website: honeyRef.current?.value || "",
    });
    openWhatsApp(url);
    trackEvent("booking_submit");
    setReady({ text, url });
    requestAnimationFrame(() => readyRef.current?.focus());
  };

  const clear = (field: BookingField) => {
    if (error?.field === field) setError(null);
  };

  if (ready) {
    return (
      <form onSubmit={(e) => e.preventDefault()} aria-live="polite">
        <h3 className="full" ref={readyRef} tabIndex={-1}>
          Votre message est prêt
        </h3>
        <p className="msg full">{ready.text}</p>
        <a className="btn full" href={ready.url} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon />
          Ouvrir WhatsApp
        </a>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmit} onFocus={onStart} noValidate>
      <label className="full" htmlFor="f-p">
        Quel voyage ?
        <select id="f-p" name="program_id" value={programId} onChange={(e) => setProgramId(e.target.value)}>
          <option value="">Je ne sais pas encore</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}, {p.duration}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor="f-n">
        Votre nom
        <input
          ref={nameRef}
          id="f-n"
          name="full_name"
          autoComplete="name"
          maxLength={120}
          value={name}
          aria-invalid={error?.field === "full_name" ? true : undefined}
          aria-describedby={error?.field === "full_name" ? "f-err" : undefined}
          onChange={(e) => {
            setName(e.target.value);
            clear("full_name");
          }}
        />
      </label>
      <label htmlFor="f-t">
        Téléphone
        <input
          ref={phoneRef}
          id="f-t"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={region === "DZ" ? "05, 06 ou 07" : "+33 6 12 34 56 78"}
          maxLength={40}
          value={phone}
          aria-invalid={error?.field === "phone" ? true : undefined}
          aria-describedby={error?.field === "phone" ? "f-err" : undefined}
          onChange={(e) => {
            setPhone(e.target.value);
            clear("phone");
          }}
        />
      </label>
      <div className="f">
        <span id="f-g">Combien de voyageurs ?</span>
        <div className="step" role="group" aria-labelledby="f-g">
          <button type="button" aria-label="Un de moins" onClick={() => setSize((n) => Math.max(1, n - 1))}>
            −
          </button>
          <output name="group_size" aria-live="polite">
            {size}
          </output>
          <button type="button" aria-label="Un de plus" onClick={() => setSize((n) => Math.min(20, n + 1))}>
            +
          </button>
        </div>
      </div>
      <label htmlFor="f-m">
        Quand, à peu près ?
        <input
          id="f-m"
          name="message"
          placeholder={selected?.dates || "Fin février"}
          maxLength={200}
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
      </label>
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-w">
          Ne pas remplir
          <input ref={honeyRef} id="f-w" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="err full" role="alert" id="f-err">
        {error?.message ?? ""}
      </p>
      <button className="btn full" type="submit">
        <WhatsAppIcon />
        Continuer sur WhatsApp
      </button>
      <p className="note full">Nous vous répondons sur WhatsApp, en général dans la journée.</p>
    </form>
  );
}
