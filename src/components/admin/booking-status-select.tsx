"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { updateBookingStatus } from "@/app/admin/actions/settings";
import { BOOKING_STATUSES, STATUS } from "@/lib/admin";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types/booking";

const HELP: Record<BookingStatus, string> = {
  new: "Pas encore de réponse",
  contacted: "Vous avez répondu, en attente du client",
  confirmed: "Le voyage est réservé",
  cancelled: "Le client ne part pas",
};

/** The four statuses as a list of choices, with what each one means. */
export function BookingStatusSelect({ bookingId, currentStatus }: { bookingId: string; currentStatus: BookingStatus }) {
  const router = useRouter();
  const [value, setValue] = useState(currentStatus);
  const [pending, startTransition] = useTransition();

  function choose(next: BookingStatus) {
    if (next === value) return;
    const before = value;
    setValue(next);
    startTransition(async () => {
      const res = await updateBookingStatus(bookingId, next);
      if (res.error) {
        setValue(before);
        toast.error("Le statut n’a pas pu être changé.", { description: res.error });
        return;
      }
      toast.success(`Statut : ${STATUS[next].label.toLowerCase()}`);
      router.refresh();
    });
  }

  return (
    <div role="radiogroup" aria-label="Statut de la demande" className="space-y-1">
      {BOOKING_STATUSES.map((s) => {
        const on = s === value;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={pending}
            onClick={() => choose(s)}
            className={cn(
              "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors disabled:cursor-wait",
              on ? "border-stone-900 bg-stone-50" : "border-transparent hover:bg-secondary/70"
            )}
          >
            <span className={cn("size-2.5 shrink-0 rounded-full", STATUS[s].dot)} />
            <span className="flex-1">
              <span className="block text-sm font-medium">{STATUS[s].label}</span>
              <span className="block text-xs text-muted-foreground">{HELP[s]}</span>
            </span>
            {on ? <Check className="size-4 text-foreground" /> : null}
          </button>
        );
      })}
    </div>
  );
}
