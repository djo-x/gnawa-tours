"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Download, Inbox, MessageCircle, Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, StatusBadge } from "@/components/admin/kit";
import { updateBookingStatus } from "@/app/admin/actions/settings";
import { BOOKING_STATUSES, STATUS, fullDate, plural, replyUrl, timeAgo } from "@/lib/admin";
import { toCsv } from "@/lib/csv";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types/booking";

export type BookingListItem = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  group_size: number;
  message: string | null;
  status: BookingStatus;
  origin_country: string | null;
  created_at: string;
  program_title: string | null;
};

type Filter = BookingStatus | "all";

/** Status picker styled like the badge, so changing it feels like clicking the badge. */
export function StatusSelect({
  value,
  onChange,
  disabled,
  label,
}: {
  value: BookingStatus;
  onChange: (s: BookingStatus) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as BookingStatus)} disabled={disabled}>
      <SelectTrigger size="sm" className="h-7 w-[8.5rem] border-transparent bg-transparent px-1.5 shadow-none hover:bg-secondary" aria-label={label}>
        <SelectValue>
          <StatusBadge status={value} />
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {BOOKING_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            <span className={cn("size-2 rounded-full", STATUS[s].dot)} />
            {STATUS[s].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function BookingsBoard({ bookings, initialStatus }: { bookings: BookingListItem[]; initialStatus: Filter }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(initialStatus);
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<Record<string, BookingStatus>>({});
  const [pending, startTransition] = useTransition();

  const rows = useMemo(() => bookings.map((b) => ({ ...b, status: local[b.id] ?? b.status })), [bookings, local]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: rows.length, new: 0, contacted: 0, confirmed: 0, cancelled: 0 };
    for (const b of rows) c[b.status] += 1;
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return rows.filter((b) => {
      if (filter !== "all" && b.status !== filter) return false;
      if (!q) return true;
      return (
        b.full_name.toLowerCase().includes(q) ||
        (b.program_title ?? "").toLowerCase().includes(q) ||
        (b.message ?? "").toLowerCase().includes(q) ||
        (b.email ?? "").toLowerCase().includes(q) ||
        (digits.length > 2 && (b.phone ?? "").replace(/\D/g, "").includes(digits))
      );
    });
  }, [rows, filter, query]);

  function changeStatus(b: BookingListItem, status: BookingStatus) {
    const before = b.status;
    setLocal((m) => ({ ...m, [b.id]: status }));
    startTransition(async () => {
      const res = await updateBookingStatus(b.id, status);
      if (res.error) {
        setLocal((m) => ({ ...m, [b.id]: before }));
        toast.error("Le statut n’a pas pu être changé.", { description: res.error });
        return;
      }
      toast.success(`${b.full_name} : ${STATUS[status].label.toLowerCase()}`);
      router.refresh();
    });
  }

  function exportCsv() {
    const csv = toCsv([
      ["Reçue le", "Nom", "Téléphone", "E-mail", "Voyage", "Voyageurs", "Période souhaitée", "Statut", "Pays"],
      ...visible.map((b) => [
        fullDate(b.created_at),
        b.full_name,
        b.phone ?? "",
        b.email ?? "",
        b.program_title ?? "",
        b.group_size,
        b.message ?? "",
        STATUS[b.status].label,
        b.origin_country ?? "",
      ]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `reservations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (bookings.length === 0) {
    return (
      <EmptyState icon={Inbox} title="Aucune demande pour le moment">
        Quand un visiteur remplit le formulaire du site, sa demande s’affiche ici et vous la recevez sur WhatsApp.
      </EmptyState>
    );
  }

  const tabs: Filter[] = ["all", ...BOOKING_STATUSES];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filtrer par statut">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={filter === t}
              onClick={() => setFilter(t)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                filter === t ? "bg-stone-900 text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {t === "all" ? "Toutes" : STATUS[t].plural}
              <span className={cn("rounded px-1 text-xs tabular-nums", filter === t ? "bg-white/15" : "bg-secondary")}>{counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 lg:w-64 lg:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom, téléphone, voyage…"
              aria-label="Rechercher une demande"
              className="pl-8"
            />
          </div>
          <Button variant="outline" onClick={exportCsv} disabled={visible.length === 0} title="Télécharger la liste affichée (Excel, Sheets)">
            <Download /> <span className="hidden sm:inline">Exporter</span>
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="Aucune demande ne correspond">
          Changez le filtre ou la recherche.
        </EmptyState>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-secondary/40 text-left text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">Client</th>
                  <th className="px-4 py-2.5 font-medium">Voyage</th>
                  <th className="px-4 py-2.5 font-medium">Période</th>
                  <th className="px-4 py-2.5 font-medium">Statut</th>
                  <th className="px-4 py-2.5 font-medium">Reçue</th>
                  <th className="px-4 py-2.5" aria-label="Actions" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {visible.map((b) => {
                  const wa = replyUrl(b.phone, b.full_name);
                  return (
                    <tr key={b.id} className={cn("group transition-colors hover:bg-secondary/40", b.status === "new" && "bg-blue-50/40")}>
                      <td className="px-4 py-3">
                        <Link href={`/admin/bookings/${b.id}`} className="block font-medium hover:underline">
                          {b.full_name}
                        </Link>
                        <span className="text-xs text-muted-foreground tabular-nums">{b.phone || b.email || "Sans téléphone"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block">{b.program_title ?? <span className="text-muted-foreground">À choisir</span>}</span>
                        <span className="text-xs text-muted-foreground">{plural(b.group_size, "voyageur")}</span>
                      </td>
                      <td className="max-w-[12rem] truncate px-4 py-3 text-muted-foreground" title={b.message ?? undefined}>
                        {b.message || "Non précisée"}
                      </td>
                      <td className="px-2 py-3">
                        <StatusSelect value={b.status} onChange={(s) => changeStatus(b, s)} disabled={pending} label={`Statut de ${b.full_name}`} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground" title={fullDate(b.created_at)}>
                        {timeAgo(b.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {wa ? (
                            <Button size="sm" variant="outline" asChild>
                              <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Répondre à ${b.full_name} sur WhatsApp`}>
                                <MessageCircle className="text-emerald-600" /> WhatsApp
                              </a>
                            </Button>
                          ) : null}
                          <Button size="icon-sm" variant="ghost" asChild>
                            <Link href={`/admin/bookings/${b.id}`} aria-label={`Ouvrir la demande de ${b.full_name}`}>
                              <ChevronRight />
                            </Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden">
            {visible.map((b) => {
              const wa = replyUrl(b.phone, b.full_name);
              return (
                <li key={b.id} className={cn("rounded-xl border bg-card p-4", b.status === "new" && "border-blue-200")}>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/admin/bookings/${b.id}`} className="min-w-0">
                      <span className="block truncate font-medium">{b.full_name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {b.program_title ?? "Voyage à choisir"} · {plural(b.group_size, "voyageur")}
                      </span>
                    </Link>
                    <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(b.created_at)}</span>
                  </div>
                  {b.message ? <p className="mt-2 text-sm text-muted-foreground">Période : {b.message}</p> : null}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <StatusSelect value={b.status} onChange={(s) => changeStatus(b, s)} disabled={pending} label={`Statut de ${b.full_name}`} />
                    {wa ? (
                      <Button size="sm" asChild className="bg-emerald-600 hover:bg-emerald-700">
                        <a href={wa} target="_blank" rel="noopener noreferrer">
                          <MessageCircle /> Répondre
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
