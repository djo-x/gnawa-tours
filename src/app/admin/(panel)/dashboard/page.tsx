import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  ExternalLink,
  ImagePlus,
  Inbox,
  MessageCircle,
  PanelsTopLeft,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/admin/kit";
import { plural, replyUrl, timeAgo } from "@/lib/admin";
import defaults from "@/lib/default-content.json";
import type { BookingStatus } from "@/types/booking";

export const metadata: Metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

type BookingRow = {
  id: string;
  full_name: string;
  phone: string | null;
  group_size: number;
  message: string | null;
  status: BookingStatus;
  created_at: string;
  programs: { title: string } | null;
};
type ProgramRow = {
  id: string;
  title: string;
  is_published: boolean;
  price_eur: number | null;
  price_dzd: number | null;
  start_date: string | null;
};

const SAMPLE_REVIEWERS = new Set(
  (defaults.dynamic_sections.find((s) => s.section_key === "testimonials")?.content as { quotes?: { name: string }[] })?.quotes?.map(
    (q) => q.name
  ) ?? []
);

async function load() {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [open, month, confirmed, programs, reviews] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, full_name, phone, group_size, message, status, created_at, programs(title)")
      .in("status", ["new", "contacted"])
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", monthStart.toISOString()),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
    supabase.from("programs").select("id, title, is_published, price_eur, price_dzd, start_date").order("display_order"),
    supabase.from("dynamic_sections").select("content").eq("section_key", "testimonials").maybeSingle(),
  ]);

  const quotes = ((reviews.data?.content as { quotes?: { name?: string }[] } | undefined)?.quotes ?? []).filter(Boolean);
  return {
    open: (open.data ?? []) as unknown as BookingRow[],
    monthCount: month.count ?? 0,
    confirmedCount: confirmed.count ?? 0,
    programs: (programs.data ?? []) as ProgramRow[],
    sampleReviews: quotes.some((q) => q.name && SAMPLE_REVIEWERS.has(q.name)),
  };
}

function greeting(d = new Date()) {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Africa/Algiers" }).format(d));
  return h < 18 ? "Bonjour" : "Bonsoir";
}

export default async function DashboardPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return <PageHeader title="Tableau de bord" description="Supabase n’est pas configuré." />;
  }
  const { open, monthCount, confirmedCount, programs, sampleReviews } = await load();
  const fresh = open.filter((b) => b.status === "new").length;
  const live = programs.filter((p) => p.is_published);
  const noPrice = live.filter((p) => !p.price_eur && !p.price_dzd);
  const noDates = live.filter((p) => !p.start_date);
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const todo = [
    {
      done: !sampleReviews,
      label: "Remplacer les avis d’exemple par de vrais avis",
      href: "/admin/sections",
    },
    {
      done: noPrice.length === 0,
      label: noPrice.length ? `Ajouter un prix à ${plural(noPrice.length, "voyage")}` : "Tous les voyages ont un prix",
      detail: noPrice.length ? "Sans prix, le site affiche « Prix sur demande »." : undefined,
      href: "/admin/programs",
    },
    {
      done: noDates.length === 0,
      label: noDates.length ? `Ajouter des dates à ${plural(noDates.length, "voyage")}` : "Tous les voyages ont des dates",
      detail: noDates.length ? "Sans dates, le site affiche « Dates sur demande »." : undefined,
      href: "/admin/programs",
    },
  ];

  const stats = [
    { label: "À traiter", value: fresh, note: fresh ? "nouvelles demandes" : "aucune nouvelle demande", href: "/admin/bookings?statut=new", accent: fresh > 0 },
    { label: "Ce mois-ci", value: monthCount, note: monthCount > 1 ? "demandes reçues" : "demande reçue", href: "/admin/bookings" },
    { label: "Confirmées", value: confirmedCount, note: "au total", href: "/admin/bookings?statut=confirmed" },
    { label: "Voyages en ligne", value: live.length, note: `sur ${programs.length}`, href: "/admin/programs" },
  ];

  return (
    <>
      <PageHeader
        title={greeting()}
        description={<span className="first-letter:uppercase">{today}</span>}
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Voir le site
              </a>
            </Button>
            <Button asChild>
              <Link href="/admin/programs/new">
                <Plus /> Nouveau voyage
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-colors hover:border-stone-300"
          >
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={`mt-1 text-3xl font-semibold tabular-nums ${s.accent ? "text-blue-600" : ""}`}>{s.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{s.note}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel
          title="Demandes en cours"
          description="Nouvelles et contactées, les plus récentes d’abord."
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/bookings">
                Tout voir <ArrowRight />
              </Link>
            </Button>
          }
          bodyClassName="p-0"
        >
          {open.length === 0 ? (
            <EmptyState icon={<Inbox className="size-5" />} title="Rien à traiter" className="m-5 border-0 bg-transparent py-8">
              Les demandes envoyées depuis le site arrivent ici, et sur WhatsApp.
            </EmptyState>
          ) : (
            <ul className="divide-y">
              {open.map((b) => {
                const wa = replyUrl(b.phone, b.full_name);
                return (
                  <li key={b.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Link href={`/admin/bookings/${b.id}`} className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium">{b.full_name}</span>
                        <StatusBadge status={b.status} />
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                        {[b.programs?.title ?? "Voyage à choisir", plural(b.group_size, "voyageur"), b.message].filter(Boolean).join(" · ")}
                      </span>
                    </Link>
                    <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{timeAgo(b.created_at)}</span>
                    {wa ? (
                      <Button size="sm" variant="outline" asChild>
                        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Répondre à ${b.full_name} sur WhatsApp`}>
                          <MessageCircle className="text-emerald-600" /> <span className="hidden sm:inline">Répondre</span>
                        </a>
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="À compléter sur le site" bodyClassName="p-2">
            <ul>
              {todo.map((t) => (
                <li key={t.label}>
                  <Link href={t.href} className="flex gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-secondary/70">
                    {t.done ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 size-4 shrink-0 text-amber-500" />
                    )}
                    <span className={`text-sm ${t.done ? "text-muted-foreground" : ""}`}>
                      {t.label}
                      {t.detail ? <span className="mt-0.5 block text-xs text-muted-foreground">{t.detail}</span> : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Raccourcis" bodyClassName="p-2">
            {[
              { href: "/admin/sections", icon: PanelsTopLeft, label: "Modifier la page d’accueil" },
              { href: "/admin/programs", icon: CalendarDays, label: "Prix et dates des voyages" },
              { href: "/admin/media", icon: ImagePlus, label: "Ajouter des photos" },
            ].map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-secondary/70">
                <Icon className="size-4 text-muted-foreground" />
                <span className="flex-1">{label}</span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </Panel>
        </div>
      </div>
    </>
  );
}
