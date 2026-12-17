"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, ExternalLink, ImageOff, Map, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, LiveBadge, Toggle, useConfirm } from "@/components/admin/kit";
import { deleteProgram, duplicateProgram, moveProgram, toggleProgramPublished } from "@/app/admin/actions/programs";
import { LEVEL, formatDates, formatPrice, todayIso } from "@/lib/site";
import type { Difficulty } from "@/types/program";

export type ProgramListItem = {
  id: string;
  title: string;
  slug: string;
  duration: string;
  difficulty: Difficulty;
  cover_image: string | null;
  is_published: boolean;
  price_eur: number | null;
  price_dzd: number | null;
  start_date: string | null;
  end_date: string | null;
  display_order: number;
};

export function ProgramsList({ programs }: { programs: ProgramListItem[] }) {
  const router = useRouter();
  const { confirm, dialog } = useConfirm();
  const [pending, startTransition] = useTransition();
  const [live, setLive] = useState<Record<string, boolean>>({});

  const run = (fn: () => Promise<{ error?: string; id?: string }>, ok?: string, after?: (id?: string) => void) =>
    startTransition(async () => {
      const res = await fn();
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (ok) toast.success(ok);
      if (after) after(res.id);
      else router.refresh();
    });

  if (programs.length === 0) {
    return (
      <EmptyState
        icon={Map}
        title="Aucun voyage pour le moment"
        action={
          <Button asChild>
            <Link href="/admin/programs/new">
              <Plus /> Créer le premier voyage
            </Link>
          </Button>
        }
      >
        Un voyage a sa propre page sur le site, avec le programme jour par jour.
      </EmptyState>
    );
  }

  const today = todayIso();

  return (
    <>
      <ol className="overflow-hidden rounded-xl border bg-card">
        {programs.map((p, i) => {
          const isLive = live[p.id] ?? p.is_published;
          const priceEur = formatPrice(p, "INTL");
          const priceDzd = formatPrice(p, "DZ");
          const price = priceEur === priceDzd ? priceEur : `${priceEur} · ${priceDzd}`;
          return (
            <li key={p.id} className="flex items-center gap-3 border-b px-3 py-3 last:border-0 sm:gap-4 sm:px-4">
              <div className="hidden flex-col sm:flex">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={i === 0 || pending}
                  onClick={() => run(() => moveProgram(p.id, "up"))}
                  aria-label={`Monter ${p.title}`}
                  title="Monter"
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={i === programs.length - 1 || pending}
                  onClick={() => run(() => moveProgram(p.id, "down"))}
                  aria-label={`Descendre ${p.title}`}
                  title="Descendre"
                >
                  <ArrowDown />
                </Button>
              </div>

              <Link href={`/admin/programs/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-secondary">
                  {p.cover_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover_image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <ImageOff className="absolute inset-0 m-auto size-4 text-muted-foreground" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium hover:underline">{p.title}</span>
                    <LiveBadge live={isLive} />
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {[p.duration, LEVEL[p.difficulty] ?? null].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {price} · {formatDates(p)}
                    {p.start_date && p.start_date.slice(0, 10) < today ? (
                      <span className="text-amber-700"> · départ passé</span>
                    ) : null}
                  </span>
                </span>
              </Link>

              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <span className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
                  En ligne
                  <Toggle
                    checked={isLive}
                    disabled={pending}
                    label={isLive ? `Mettre ${p.title} hors ligne` : `Mettre ${p.title} en ligne`}
                    onChange={(next) => {
                      setLive((m) => ({ ...m, [p.id]: next }));
                      run(
                        async () => {
                          const res = await toggleProgramPublished(p.id, next);
                          if (res.error) setLive((m) => ({ ...m, [p.id]: !next }));
                          return res;
                        },
                        next ? `${p.title} est en ligne` : `${p.title} est hors ligne`
                      );
                    }}
                  />
                </span>
                <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
                  <Link href={`/admin/programs/${p.id}`}>
                    <Pencil /> Modifier
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Plus d’actions pour ${p.title}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem asChild className="sm:hidden">
                      <Link href={`/admin/programs/${p.id}`}>
                        <Pencil /> Modifier
                      </Link>
                    </DropdownMenuItem>
                    {isLive ? (
                      <DropdownMenuItem asChild>
                        <a href={`/voyages/${p.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink /> Voir sur le site
                        </a>
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem
                      className="md:hidden"
                      onSelect={() =>
                        run(() => toggleProgramPublished(p.id, !isLive), isLive ? `${p.title} est hors ligne` : `${p.title} est en ligne`)
                      }
                    >
                      {isLive ? "Mettre hors ligne" : "Mettre en ligne"}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() =>
                        run(
                          () => duplicateProgram(p.id),
                          "Copie créée, hors ligne. Modifiez-la puis mettez-la en ligne.",
                          (id) => (id ? router.push(`/admin/programs/${id}`) : router.refresh())
                        )
                      }
                    >
                      <Copy /> Dupliquer
                    </DropdownMenuItem>
                    <DropdownMenuItem className="sm:hidden" disabled={i === 0} onSelect={() => run(() => moveProgram(p.id, "up"))}>
                      <ArrowUp /> Monter
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="sm:hidden"
                      disabled={i === programs.length - 1}
                      onSelect={() => run(() => moveProgram(p.id, "down"))}
                    >
                      <ArrowDown /> Descendre
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={async () => {
                        const ok = await confirm({
                          title: `Supprimer « ${p.title} » ?`,
                          description:
                            "La page du voyage disparaît du site. Les demandes déjà reçues pour ce voyage sont gardées. Pour le cacher sans le perdre, mettez-le plutôt hors ligne.",
                          confirmLabel: "Supprimer le voyage",
                          danger: true,
                        });
                        if (ok) run(() => deleteProgram(p.id), "Voyage supprimé");
                      }}
                    >
                      <Trash2 /> Supprimer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ol>
      {dialog}
    </>
  );
}
