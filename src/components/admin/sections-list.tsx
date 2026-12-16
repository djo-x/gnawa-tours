"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlignLeft,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CircleHelp,
  Columns2,
  Images,
  LayoutGrid,
  Lock,
  Map,
  MapPinned,
  MessageSquareQuote,
  MoreHorizontal,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Panel, Pill, Toggle, useConfirm } from "@/components/admin/kit";
import { deleteSection, moveSection, toggleSectionVisibility } from "@/app/admin/actions/sections";
import { KINDS, kindOf, type SectionKind } from "@/lib/section-kinds";
import { cn } from "@/lib/utils";
import type { DynamicSection } from "@/types/section";

export type SectionListItem = DynamicSection & { empty: boolean };

export const KIND_ICON: Record<SectionKind, LucideIcon> = {
  centered: AlignLeft,
  side: Columns2,
  grid: LayoutGrid,
  gallery: Images,
  reviews: MessageSquareQuote,
  faq: CircleHelp,
  map: MapPinned,
};

function FixedRow({ icon: Icon, title, text, href, linkLabel }: { icon: LucideIcon; title: string; text: string; href?: string; linkLabel?: string }) {
  return (
    <li className="flex items-center gap-3 bg-secondary/30 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-card text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{text}</span>
      </span>
      {href ? (
        <Button variant="ghost" size="sm" asChild>
          <Link href={href}>
            {linkLabel} <ArrowRight />
          </Link>
        </Button>
      ) : (
        <Lock className="mr-2 size-3.5 text-muted-foreground" aria-label="Bloc fixe" />
      )}
    </li>
  );
}

export function SectionsList({ sections, tripCount }: { sections: SectionListItem[]; tripCount: number }) {
  const router = useRouter();
  const { confirm, dialog } = useConfirm();
  const [pending, startTransition] = useTransition();
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  const run = (fn: () => Promise<{ error?: string }>, ok?: string) =>
    startTransition(async () => {
      const res = await fn();
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (ok) toast.success(ok);
      router.refresh();
    });

  return (
    <Panel
      title="Sections de la page"
      description="Montez ou descendez une section pour changer sa place. Une section masquée reste ici, prête à être réaffichée."
      bodyClassName="p-0"
    >
      <ol className="divide-y">
        <FixedRow icon={ArrowUp} title="Bandeau principal" text="Modifié juste au-dessus." />
        <FixedRow
          icon={Map}
          title="Nos voyages"
          text={`${tripCount} voyage${tripCount > 1 ? "s" : ""} en ligne, dans l’ordre de la page Voyages.`}
          href="/admin/programs"
          linkLabel="Voyages"
        />
        {sections.map((s, i) => {
          const kind = kindOf(s);
          const Icon = KIND_ICON[kind];
          const isVisible = visible[s.id] ?? s.is_visible;
          return (
            <li key={s.id} className={cn("flex items-center gap-2 px-2 py-3 sm:gap-3 sm:px-4", !isVisible && "bg-secondary/20")}>
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={i === 0 || pending}
                  onClick={() => run(() => moveSection(s.id, "up"))}
                  aria-label={`Monter ${s.title}`}
                  title="Monter"
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={i === sections.length - 1 || pending}
                  onClick={() => run(() => moveSection(s.id, "down"))}
                  aria-label={`Descendre ${s.title}`}
                  title="Descendre"
                >
                  <ArrowDown />
                </Button>
              </div>
              <Link href={`/admin/sections/${s.id}`} className={cn("flex min-w-0 flex-1 items-center gap-3", !isVisible && "opacity-60")}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium hover:underline">{s.title || "Sans titre"}</span>
                    {!isVisible ? <Pill>Masquée</Pill> : s.empty ? <Pill tone="amber">Vide, ne s’affiche pas</Pill> : null}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{KINDS[kind].label}</span>
                </span>
              </Link>
              <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                Affichée
                <Toggle
                  checked={isVisible}
                  disabled={pending}
                  label={isVisible ? `Masquer ${s.title}` : `Afficher ${s.title}`}
                  onChange={(next) => {
                    setVisible((m) => ({ ...m, [s.id]: next }));
                    run(async () => {
                      const res = await toggleSectionVisibility(s.id, next);
                      if (res.error) setVisible((m) => ({ ...m, [s.id]: !next }));
                      return res;
                    }, next ? `« ${s.title} » est affichée` : `« ${s.title} » est masquée`);
                  }}
                />
              </span>
              <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
                <Link href={`/admin/sections/${s.id}`}>
                  <Pencil /> Modifier
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Plus d’actions pour ${s.title}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild className="sm:hidden">
                    <Link href={`/admin/sections/${s.id}`}>
                      <Pencil /> Modifier
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="sm:hidden"
                    onSelect={() => run(() => toggleSectionVisibility(s.id, !isVisible), isVisible ? "Section masquée" : "Section affichée")}
                  >
                    {isVisible ? "Masquer" : "Afficher"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="sm:hidden" />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={async () => {
                      const ok = await confirm({
                        title: `Supprimer « ${s.title} » ?`,
                        description: "Son contenu sera perdu. Pour la cacher sans la perdre, masquez-la plutôt.",
                        confirmLabel: "Supprimer la section",
                        danger: true,
                      });
                      if (ok) run(() => deleteSection(s.id), "Section supprimée");
                    }}
                  >
                    <Trash2 /> Supprimer
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
        <FixedRow icon={Lock} title="Réservation et pied de page" text="Le formulaire WhatsApp et le bas de page. Les coordonnées se changent dans Paramètres." href="/admin/settings" linkLabel="Paramètres" />
      </ol>
      {dialog}
    </Panel>
  );
}
