import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, Panel } from "@/components/admin/kit";
import {
  EMPTY_SUMMARY,
  PERIODS,
  type Row,
  type Summary,
  clickLabel,
  countryLabel,
  deviceLabel,
  delta,
  duration,
  fillDays,
  languageLabel,
  pageLabel,
  periodRange,
} from "@/lib/analytics-view";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Statistiques" };
export const dynamic = "force-dynamic";

const num = new Intl.NumberFormat("fr-FR");
const dayFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

async function load(period: string | undefined) {
  const range = periodRange(period);
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const [now, before, bookings, programs] = await Promise.all([
    supabase.rpc("analytics_summary", { start_at: range.since.toISOString(), end_at: range.until.toISOString() }),
    supabase.rpc("analytics_summary", { start_at: range.prevSince.toISOString(), end_at: range.prevUntil.toISOString() }),
    supabase.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", range.since.toISOString()),
    supabase.from("programs").select("slug, title"),
  ]);
  if (now.error) console.error("[analytics] summary failed:", now.error.message);
  const trips = Object.fromEntries(((programs.data ?? []) as { slug: string; title: string }[]).map((p) => [p.slug, p.title]));
  return {
    range,
    ready: !now.error,
    s: { ...EMPTY_SUMMARY, ...((now.data as Summary | null) ?? {}) },
    prev: { ...EMPTY_SUMMARY, ...((before.data as Summary | null) ?? {}) },
    bookings: bookings.count ?? 0,
    trips,
  };
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return <PageHeader title="Statistiques" description="Supabase n’est pas configuré." />;
  }
  const { periode } = await searchParams;
  const { range, ready, s, prev, bookings, trips } = await load(periode);
  const days = fillDays(s.days, range.since, range.until);

  const tiles = [
    { label: "Visiteurs", value: num.format(s.visitors), d: delta(s.visitors, prev.visitors) },
    { label: "Pages vues", value: num.format(s.pageviews), d: delta(s.pageviews, prev.pageviews) },
    { label: "Temps moyen", value: duration(s.avg_seconds), d: delta(s.avg_seconds ?? 0, prev.avg_seconds ?? 0) },
    { label: "Rebond", value: s.bounce === null ? "–" : `${s.bounce} %`, note: "une seule page vue" },
  ];

  return (
    <>
      <PageHeader
        title="Statistiques"
        description="Qui visite le site, d’où, et ce qu’ils regardent. Sans cookie, sans adresse IP enregistrée."
        actions={
          <nav aria-label="Période" className="flex rounded-lg border bg-card p-0.5">
            {PERIODS.map((p) => (
              <Link
                key={p.key}
                href={`/admin/analytics?periode=${p.key}`}
                aria-current={p.key === range.period.key ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  p.key === range.period.key ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        }
      />

      {!ready ? (
        <EmptyState icon={<ShieldCheck className="size-5" />} title="Les statistiques ne sont pas encore activées">
          Exécutez <code>supabase/migrations/012_analytics.sql</code> dans Supabase, puis revenez ici.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <p className="text-sm text-muted-foreground">{t.label}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">{t.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.d ? (
                    <>
                      <span className={t.d.up ? "text-emerald-700" : "text-rose-700"}>{t.d.text}</span> vs période précédente
                    </>
                  ) : (
                    (t.note ?? "pas de comparaison")
                  )}
                </p>
              </div>
            ))}
          </div>

          <Panel className="mt-6" title="Visiteurs par jour" description={`${range.period.label}, heure d’Alger`}>
            <DayChart days={days} />
          </Panel>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Du site à la demande" description="Visiteurs à chaque étape de la réservation.">
              <Funnel
                steps={[
                  { label: "Ont visité le site", value: s.funnel.visitors },
                  { label: "Ont ouvert un voyage", value: s.funnel.trip_views },
                  { label: "Ont commencé le formulaire", value: s.funnel.form_start },
                  { label: "Ont envoyé une demande", value: s.funnel.submitted },
                ]}
                footer={`${num.format(bookings)} demande${bookings > 1 ? "s" : ""} enregistrée${bookings > 1 ? "s" : ""} dans Réservations sur la même période (y compris les visiteurs qui ont refusé les statistiques).`}
              />
            </Panel>
            <Panel title="Clics" description="Boutons Réserver et liens de contact.">
              <Bars rows={s.clicks} label={(r) => clickLabel(r.label)} value={(r) => r.n ?? 0} unit="clic" />
            </Panel>
            <Panel title="Pages">
              <Bars rows={s.pages} label={(r) => pageLabel(r.label, trips)} />
            </Panel>
            <Panel title="Sources" description="Le site d’où venaient les visiteurs. Les visites directes n’apparaissent pas.">
              <Bars rows={s.referrers} />
              {s.campaigns.length ? (
                <div className="border-t pt-4">
                  <p className="mb-3 text-sm font-medium">Campagnes (liens utm_)</p>
                  <Bars rows={s.campaigns} />
                </div>
              ) : null}
            </Panel>
            <Panel title="Pays">
              <Bars rows={s.countries} label={(r) => countryLabel(r.label)} />
            </Panel>
            <Panel title="Villes" description="Approximatives, déduites du réseau. L’adresse IP n’est jamais enregistrée.">
              <Bars rows={s.cities} />
            </Panel>
            <Panel title="Appareils">
              <Bars rows={s.devices} label={(r) => deviceLabel(r.label)} />
              <div className="grid gap-6 border-t pt-4 sm:grid-cols-2">
                <div>
                  <p className="mb-3 text-sm font-medium">Navigateurs</p>
                  <Bars rows={s.browsers} />
                </div>
                <div>
                  <p className="mb-3 text-sm font-medium">Systèmes</p>
                  <Bars rows={s.systems} />
                </div>
              </div>
            </Panel>
            <Panel title="Langues et lecture">
              <Bars rows={s.languages} label={(r) => languageLabel(r.label)} />
              <div className="border-t pt-4">
                <p className="mb-3 text-sm font-medium">Jusqu’où ils descendent dans la page</p>
                <Bars
                  rows={s.scroll.map((x) => ({ label: String(x.label), n: x.n }))}
                  label={(r) => (r.label === "100" ? "Jusqu’en bas" : `${r.label} % de la page`)}
                  value={(r) => r.n ?? 0}
                  unit="page"
                  sort={false}
                />
              </div>
            </Panel>
          </div>

          <p className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-px size-4 shrink-0" />
            Mesure d’audience anonyme : aucun cookie, aucune adresse IP ni identifiant conservé. Un même visiteur n’est
            reconnu que le jour même. Les visiteurs qui l’ont refusé (Global Privacy Control, Do Not Track ou la page
            Confidentialité) ne sont pas comptés. Les données de plus de 13 mois sont effacées automatiquement.
          </p>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------- pieces */

function DayChart({ days }: { days: Summary["days"] }) {
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const label = (day: string) => dayFmt.format(new Date(`${day}T00:00:00Z`));
  if (days.every((d) => d.visitors === 0)) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Aucune visite sur cette période pour l’instant.</p>;
  }
  return (
    <div>
      <div className="flex gap-3">
        <div className="flex h-48 flex-col justify-between text-right text-xs tabular-nums text-muted-foreground">
          <span>{num.format(max)}</span>
          <span>0</span>
        </div>
        <div className="relative flex h-48 flex-1 items-end gap-[2px] border-b border-stone-200">
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-stone-200" />
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full min-w-0 flex-1 items-end">
              <div
                className="w-full rounded-t-[4px] bg-brand/80 transition-colors group-hover:bg-brand"
                style={{ height: `${(d.visitors / max) * 100}%`, minHeight: d.visitors ? 2 : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md group-hover:block">
                <span className="block font-medium first-letter:uppercase">{longDayFmt.format(new Date(`${d.day}T00:00:00Z`))}</span>
                {num.format(d.visitors)} visiteur{d.visitors > 1 ? "s" : ""} · {num.format(d.pageviews)} page{d.pageviews > 1 ? "s" : ""}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between pl-9 text-xs text-muted-foreground">
        <span>{label(days[0].day)}</span>
        {days.length > 2 ? <span>{label(days[Math.floor(days.length / 2)].day)}</span> : null}
        <span>{label(days[days.length - 1].day)}</span>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Voir en tableau</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">Jour</th>
              <th className="py-1 text-right font-medium">Visiteurs</th>
              <th className="py-1 text-right font-medium">Pages vues</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <td className="py-1 first-letter:uppercase">{longDayFmt.format(new Date(`${d.day}T00:00:00Z`))}</td>
                <td className="py-1 text-right">{num.format(d.visitors)}</td>
                <td className="py-1 text-right">{num.format(d.pageviews)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** A ranked list with a thin bar behind each line: label on the left, number on the right. */
function Bars({
  rows,
  label = (r) => r.label,
  value = (r) => r.visitors ?? 0,
  unit = "visiteur",
  sort = true,
}: {
  rows: Row[];
  label?: (r: Row) => string;
  value?: (r: Row) => number;
  unit?: string;
  sort?: boolean;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">Rien pour l’instant.</p>;
  const list = sort ? [...rows].sort((a, b) => value(b) - value(a)) : rows;
  const max = Math.max(1, ...list.map(value));
  return (
    <ul className="space-y-1.5">
      {list.map((r) => {
        const v = value(r);
        return (
          <li key={r.label} className="relative flex items-center justify-between gap-3 px-2 py-1 text-sm" title={`${num.format(v)} ${unit}${v > 1 ? "s" : ""}`}>
            <span className="absolute inset-y-0 left-0 rounded-[4px] bg-brand-soft" style={{ width: `${(v / max) * 100}%` }} aria-hidden="true" />
            <span className="relative min-w-0 truncate">{label(r)}</span>
            <span className="relative shrink-0 tabular-nums text-muted-foreground">{num.format(v)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Funnel({ steps, footer }: { steps: { label: string; value: number }[]; footer: string }) {
  const top = Math.max(1, steps[0]?.value ?? 0);
  return (
    <div className="space-y-3">
      {steps.map((st, i) => {
        const pct = Math.round((st.value / top) * 100);
        return (
          <div key={st.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{st.label}</span>
              <span className="tabular-nums text-muted-foreground">
                {num.format(st.value)}
                {i > 0 ? <span className="ml-2 text-xs">{pct} %</span> : null}
              </span>
            </div>
            <div className="h-2 rounded-full bg-secondary">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
      <p className="pt-1 text-xs text-muted-foreground">{footer}</p>
    </div>
  );
}
