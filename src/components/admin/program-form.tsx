"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, MapPin, Moon, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createProgram, updateProgram } from "@/app/admin/actions/programs";
import type { Difficulty, Program } from "@/types/program";
import type { ProgramInput } from "@/lib/program-schema";
import { LEVEL, durationFromDates, slugify } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Field, Hint, LiveBadge, PageHeader, Panel, SaveBar, Switch, useConfirm, useLeaveWarning } from "@/components/admin/kit";
import { ImageField, ImageList, MoveButtons, RemoveButton, StringList, move } from "@/components/admin/fields";

type Day = { title: string; description: string; night: string; image: string };

interface FormState {
  title: string;
  slug: string;
  description: string;
  duration: string;
  difficulty: Difficulty;
  display_order: string;
  is_published: boolean;
  highlights: string[];
  facts: { label: string; value: string }[];
  notice: string;
  price_eur: string;
  price_dzd: string;
  start_date: string;
  end_date: string;
  cover_image: string;
  gallery_urls: string[];
  itinerary: Day[];
  included: string[];
  packing: string[];
  faq: { q: string; a: string }[];
  latitude: string;
  longitude: string;
}

const s = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** Old rows may lack the new fields: treat them as empty. */
export function toFormState(p?: Program | null): FormState {
  const raw = (p ?? {}) as Partial<Program>;
  return {
    title: s(raw.title),
    slug: s(raw.slug),
    description: s(raw.description),
    duration: s(raw.duration),
    difficulty: (raw.difficulty as Difficulty) || "moderate",
    display_order: s(raw.display_order ?? 0),
    is_published: raw.is_published ?? false,
    highlights: arr<string>(raw.highlights),
    facts: arr<{ label: string; value: string }>(raw.facts).map((f) => ({ label: s(f?.label), value: s(f?.value) })),
    notice: s(raw.notice),
    price_eur: raw.price_eur ? String(raw.price_eur) : "",
    price_dzd: raw.price_dzd ? String(raw.price_dzd) : "",
    start_date: s(raw.start_date),
    end_date: s(raw.end_date),
    cover_image: s(raw.cover_image),
    gallery_urls: arr<string>(raw.gallery_urls),
    itinerary: arr<Record<string, unknown>>(raw.itinerary).map((d) => ({
      title: s(d?.title),
      description: s(d?.description),
      night: s(d?.night),
      image: s(d?.image),
    })),
    included: arr<string>(raw.included),
    packing: arr<string>(raw.packing),
    faq: arr<{ q: string; a: string }>(raw.faq).map((f) => ({ q: s(f?.q), a: s(f?.a) })),
    latitude: raw.latitude == null ? "" : String(raw.latitude),
    longitude: raw.longitude == null ? "" : String(raw.longitude),
  };
}

export function toPayload(f: FormState): ProgramInput {
  return {
    title: f.title,
    slug: f.slug,
    description: f.description,
    duration: f.duration,
    difficulty: f.difficulty,
    display_order: Number(f.display_order) || 0,
    is_published: f.is_published,
    highlights: f.highlights,
    facts: f.facts,
    notice: f.notice,
    price_eur: f.price_eur.trim() === "" ? null : Number(f.price_eur.replace(",", ".")),
    price_dzd: f.price_dzd.trim() === "" ? null : Number(f.price_dzd.replace(",", ".")),
    start_date: f.start_date || null,
    end_date: f.end_date || null,
    cover_image: f.cover_image,
    gallery_urls: f.gallery_urls,
    itinerary: f.itinerary.map((d, i) => ({
      day: i + 1,
      title: d.title,
      description: d.description,
      night: d.night,
      image: d.image,
    })),
    included: f.included,
    packing: f.packing,
    faq: f.faq,
    latitude: f.latitude.trim() === "" ? null : Number(f.latitude.replace(",", ".")),
    longitude: f.longitude.trim() === "" ? null : Number(f.longitude.replace(",", ".")),
  };
}

const PARTS = [
  { id: "essentiel", label: "L’essentiel" },
  { id: "prix", label: "Prix et dates" },
  { id: "photos", label: "Photos" },
  { id: "jours", label: "Jour par jour" },
  { id: "inclus", label: "Inclus et sac" },
  { id: "questions", label: "Questions" },
  { id: "carte", label: "Position sur la carte" },
];

const FORM_ID = "program-form";

export function ProgramEditor({ program }: { program: Program | null }) {
  const router = useRouter();
  const initial = useMemo(() => toFormState(program), [program]);
  const [baseline, setBaseline] = useState(initial);
  const [f, setF] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(program));
  const [openDay, setOpenDay] = useState<number | null>(program ? null : 0);
  const { confirm, dialog } = useConfirm();
  const dirty = useMemo(() => JSON.stringify(f) !== JSON.stringify(baseline), [f, baseline]);
  useLeaveWarning(dirty);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((prev) => ({ ...prev, [k]: v }));
  // Changing a date rewrites the duration, so "6 jours" never sits next to 8 days of dates.
  const setDate = (k: "start_date" | "end_date", v: string) =>
    setF((prev) => {
      const next = { ...prev, [k]: v };
      const derived = durationFromDates(next);
      return derived ? { ...next, duration: derived } : next;
    });
  const datesDuration = durationFromDates(f);
  const setDay = (i: number, patch: Partial<Day>) =>
    setF((prev) => ({ ...prev, itinerary: prev.itinerary.map((d, j) => (j === i ? { ...d, ...patch } : d)) }));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const payload = toPayload(f);
    const result = program ? await updateProgram(program.id, payload) : await createProgram(payload);
    setSaving(false);
    if (result.error) {
      toast.error("Le voyage n’a pas été enregistré.", { description: result.error });
      return;
    }
    setBaseline(f);
    if (!program && result.id) {
      toast.success("Voyage créé", { description: f.is_published ? "Il est en ligne." : "Il est hors ligne pour l’instant." });
      router.replace(`/admin/programs/${result.id}`);
      return;
    }
    toast.success("Modifications enregistrées", { description: f.is_published ? "Le site est à jour." : undefined });
    router.refresh();
  }

  const leave = async (e: React.MouseEvent) => {
    if (!dirty) return;
    e.preventDefault();
    const ok = await confirm({
      title: "Quitter sans enregistrer ?",
      description: "Les modifications de ce voyage seront perdues.",
      confirmLabel: "Quitter sans enregistrer",
      cancelLabel: "Rester",
      danger: true,
    });
    if (ok) router.push("/admin/programs");
  };

  const mapsUrl =
    f.latitude && f.longitude ? `https://www.google.com/maps?q=${encodeURIComponent(`${f.latitude},${f.longitude}`)}` : null;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/programs", label: "Voyages", onClick: leave }}
        title={f.title.trim() || (program ? "Sans titre" : "Nouveau voyage")}
        badge={program ? <LiveBadge live={baseline.is_published} on="En ligne" off="Hors ligne" /> : null}
        actions={
          program && baseline.is_published ? (
            <Button variant="outline" asChild>
              <a href={`/voyages/${program.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Voir sur le site
              </a>
            </Button>
          ) : null
        }
      />

      <div className="grid gap-8 lg:grid-cols-[11rem_1fr]">
        <nav aria-label="Parties du voyage" className="hidden lg:block">
          <ul className="sticky top-8 space-y-0.5 text-sm">
            {PARTS.map((p) => (
              <li key={p.id}>
                <a href={`#${p.id}`} className="block rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <form id={FORM_ID} onSubmit={handleSubmit} className="min-w-0 space-y-6">
          <Panel>
            <Switch
              id="is_published"
              checked={f.is_published}
              onChange={(v) => set("is_published", v)}
              label="En ligne sur le site"
              description={
                f.is_published
                  ? "Visible dans « Nos voyages », sur la carte et avec sa propre page."
                  : "Caché du site. Vous pouvez le préparer tranquillement, puis le mettre en ligne."
              }
            />
          </Panel>

          <Panel id="essentiel" title="L’essentiel" description="Ce que le visiteur lit en premier.">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nom du voyage" htmlFor="title">
                <Input
                  id="title"
                  required
                  value={f.title}
                  placeholder="Tadrart Rouge"
                  onChange={(e) => {
                    const title = e.target.value;
                    setF((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }));
                  }}
                />
              </Field>
              <Field label="Adresse de la page" htmlFor="slug" hint="Remplie automatiquement à partir du nom. Changez-la seulement si nécessaire.">
                <div className="flex rounded-md shadow-xs">
                  <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-secondary px-2.5 text-sm text-muted-foreground">
                    /voyages/
                  </span>
                  <Input
                    id="slug"
                    required
                    className="rounded-l-none shadow-none"
                    value={f.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value);
                    }}
                    onBlur={() => set("slug", slugify(f.slug))}
                  />
                </div>
              </Field>
            </div>

            <Field
              label="Description"
              htmlFor="description"
              hint="La première ligne est l’accroche : elle s’affiche en grand et sur la carte du voyage. Chaque ligne suivante devient un paragraphe."
            >
              <Textarea id="description" rows={6} value={f.description} onChange={(e) => set("description", e.target.value)} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Durée"
                htmlFor="duration"
                hint={
                  datesDuration
                    ? datesDuration === f.duration.trim()
                      ? "Calculée à partir des dates de départ et de retour."
                      : <span className="text-amber-700">Les dates donnent {datesDuration}. Tant que les dates sont à venir, c’est ce qui s’affiche sur le site. <button type="button" className="underline" onClick={() => set("duration", datesDuration)}>Utiliser {datesDuration}</button></span>
                    : undefined
                }
              >
                <Input id="duration" required value={f.duration} placeholder="6 jours / 5 nuits" onChange={(e) => set("duration", e.target.value)} />
              </Field>
              <Field label="Niveau" htmlFor="difficulty">
                <Select value={f.difficulty} onValueChange={(v) => set("difficulty", v as Difficulty)}>
                  <SelectTrigger id="difficulty" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(LEVEL) as Difficulty[]).map((d) => (
                      <SelectItem key={d} value={d}>
                        {LEVEL[d]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Points forts" hint="Les moments clés du voyage, affichés en liste sur sa page.">
              <StringList items={f.highlights} onChange={(v) => set("highlights", v)} addLabel="Ajouter un point fort" itemLabel="point fort" placeholder="Coucher de soleil à Tin Merzouga" />
            </Field>

            <Field label="En bref" optional hint="Lignes ajoutées sous la durée et le niveau, par exemple Transport : 4x4 avec guides locaux.">
              <div className="space-y-1.5">
                {f.facts.map((fact, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <Input
                      value={fact.label}
                      placeholder="Transport"
                      aria-label={`Intitulé ${i + 1}`}
                      className="max-w-[10rem]"
                      onChange={(e) => set("facts", f.facts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    />
                    <Input
                      value={fact.value}
                      placeholder="4x4 avec guides locaux"
                      aria-label={`Valeur ${i + 1}`}
                      onChange={(e) => set("facts", f.facts.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                    />
                    <MoveButtons index={i} count={f.facts.length} label={`la ligne ${i + 1}`} onMove={(a, b) => set("facts", move(f.facts, a, b))} />
                    <RemoveButton label={`Supprimer la ligne ${i + 1}`} onClick={() => set("facts", f.facts.filter((_, j) => j !== i))} />
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => set("facts", [...f.facts, { label: "", value: "" }])}>
                  <Plus /> Ajouter une ligne
                </Button>
              </div>
            </Field>

            <Field label="Avertissement" htmlFor="notice" optional hint="Affiché dans un encadré sous la description. Laissez vide pour ne rien afficher.">
              <Textarea id="notice" rows={2} value={f.notice} onChange={(e) => set("notice", e.target.value)} />
            </Field>
          </Panel>

          <Panel id="prix" title="Prix et dates" description="Prix par personne. Laissez vide pour afficher « Prix sur demande » ou « Dates sur demande ». Une fois la date de départ passée, le site affiche « Dates sur demande » jusqu’à la prochaine.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Prix en euros" htmlFor="price_eur" hint="Montré aux visiteurs hors d’Algérie.">
                <div className="relative">
                  <Input id="price_eur" type="number" min="0" step="1" inputMode="numeric" placeholder="Sur demande" className="pr-10" value={f.price_eur} onChange={(e) => set("price_eur", e.target.value)} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">€</span>
                </div>
              </Field>
              <Field label="Prix en dinars" htmlFor="price_dzd" hint="Montré aux visiteurs en Algérie.">
                <div className="relative">
                  <Input id="price_dzd" type="number" min="0" step="1" inputMode="numeric" placeholder="Sur demande" className="pr-12" value={f.price_dzd} onChange={(e) => set("price_dzd", e.target.value)} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">DZD</span>
                </div>
              </Field>
              <Field label="Date de départ" htmlFor="start_date">
                <Input id="start_date" type="date" value={f.start_date} onChange={(e) => setDate("start_date", e.target.value)} />
              </Field>
              <Field label="Date de retour" htmlFor="end_date">
                <Input id="end_date" type="date" min={f.start_date || undefined} value={f.end_date} onChange={(e) => setDate("end_date", e.target.value)} />
              </Field>
            </div>
          </Panel>

          <Panel id="photos" title="Photos">
            <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
              <Field label="Photo principale" hint="En grand en haut de la page du voyage, et sur sa carte dans « Nos voyages ».">
                <ImageField value={f.cover_image} onChange={(v) => set("cover_image", v)} label="photo principale" />
              </Field>
              <Field label="Galerie" hint="Le bloc « En images » de la page. L’ordre ici est l’ordre sur le site.">
                <ImageList urls={f.gallery_urls} onChange={(v) => set("gallery_urls", v)} label="galerie" />
              </Field>
            </div>
          </Panel>

          <Panel
            id="jours"
            title="Jour par jour"
            description={`${f.itinerary.length} jour${f.itinerary.length > 1 ? "s" : ""}. Cliquez sur un jour pour le modifier.`}
            bodyClassName="space-y-2"
          >
            {f.itinerary.map((d, i) => {
              const open = openDay === i;
              return (
                <div key={i} className={cn("rounded-lg border", open && "border-stone-300 shadow-sm")}>
                  <div className="flex items-center gap-2 p-2 pl-3">
                    <button
                      type="button"
                      onClick={() => setOpenDay(open ? null : i)}
                      aria-expanded={open}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-secondary text-xs font-semibold">
                        {d.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={d.image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          `J${i + 1}`
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">Jour {i + 1}</span>
                        <span className="block truncate text-sm font-medium">{d.title || "Sans titre"}</span>
                      </span>
                      <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
                    </button>
                    <MoveButtons
                      index={i}
                      count={f.itinerary.length}
                      label={`le jour ${i + 1}`}
                      onMove={(a, b) => {
                        set("itinerary", move(f.itinerary, a, b));
                        if (openDay === a) setOpenDay(b);
                      }}
                    />
                    <RemoveButton
                      label={`Supprimer le jour ${i + 1}`}
                      onClick={async () => {
                        const ok =
                          !d.title && !d.description
                            ? true
                            : await confirm({
                                title: `Supprimer le jour ${i + 1} ?`,
                                description: "Les jours suivants seront renumérotés.",
                                confirmLabel: "Supprimer le jour",
                                danger: true,
                              });
                        if (!ok) return;
                        set("itinerary", f.itinerary.filter((_, j) => j !== i));
                        setOpenDay(null);
                      }}
                    />
                  </div>
                  {open ? (
                    <div className="grid gap-5 border-t p-4 md:grid-cols-[1fr_15rem]">
                      <div className="space-y-4">
                        <Field label="Titre du jour" htmlFor={`day-${i}-title`}>
                          <Input id={`day-${i}-title`} value={d.title} placeholder="Arrivée à Djanet" onChange={(e) => setDay(i, { title: e.target.value })} autoFocus={!d.title} />
                        </Field>
                        <Field label="Au programme" htmlFor={`day-${i}-desc`} hint="Une ligne = une étape.">
                          <Textarea id={`day-${i}-desc`} rows={5} value={d.description} onChange={(e) => setDay(i, { description: e.target.value })} />
                        </Field>
                        <Field label={<span className="inline-flex items-center gap-1.5"><Moon className="size-3.5" /> La nuit</span>} htmlFor={`day-${i}-night`} optional>
                          <Input id={`day-${i}-night`} value={d.night} placeholder="Dîner et bivouac sous les étoiles" onChange={(e) => setDay(i, { night: e.target.value })} />
                        </Field>
                      </div>
                      <Field label="Photo du jour" hint="Sans photo, la photo principale est utilisée.">
                        <ImageField value={d.image} onChange={(v) => setDay(i, { image: v })} label={`photo du jour ${i + 1}`} previewClassName="aspect-[4/3] w-full" />
                      </Field>
                    </div>
                  ) : null}
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed"
              onClick={() => {
                set("itinerary", [...f.itinerary, { title: "", description: "", night: "", image: "" }]);
                setOpenDay(f.itinerary.length);
              }}
            >
              <Plus /> Ajouter le jour {f.itinerary.length + 1}
            </Button>
          </Panel>

          <Panel id="inclus" title="Inclus et sac">
            <div className="grid gap-6 lg:grid-cols-2">
              <Field label="Tout est compris" hint="Ce que le prix comprend.">
                <StringList items={f.included} onChange={(v) => set("included", v)} addLabel="Ajouter" itemLabel="élément inclus" placeholder="Vol Alger, Djanet" />
              </Field>
              <Field label="Dans votre sac" hint="Ce que le voyageur doit apporter.">
                <StringList items={f.packing} onChange={(v) => set("packing", v)} addLabel="Ajouter" itemLabel="élément du sac" placeholder="Lampe frontale" />
              </Field>
            </div>
          </Panel>

          <Panel id="questions" title="Questions" description="Le bloc « Bon à savoir » de la page du voyage." bodyClassName="space-y-3">
            {f.faq.length === 0 ? <Hint>Aucune question. Le bloc ne s’affiche pas.</Hint> : null}
            {f.faq.map((q, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <Input
                    value={q.q}
                    placeholder="Question"
                    aria-label={`Question ${i + 1}`}
                    className="font-medium"
                    onChange={(e) => set("faq", f.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                  />
                  <MoveButtons index={i} count={f.faq.length} label={`la question ${i + 1}`} onMove={(a, b) => set("faq", move(f.faq, a, b))} />
                  <RemoveButton label={`Supprimer la question ${i + 1}`} onClick={() => set("faq", f.faq.filter((_, j) => j !== i))} />
                </div>
                <Textarea
                  rows={2}
                  value={q.a}
                  placeholder="Réponse"
                  aria-label={`Réponse ${i + 1}`}
                  onChange={(e) => set("faq", f.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set("faq", [...f.faq, { q: "", a: "" }])}>
              <Plus /> Ajouter une question
            </Button>
          </Panel>

          <Panel id="carte" title="Position sur la carte" description="Le point du voyage sur la carte de l’accueil. Sans position, le voyage n’y apparaît pas.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Latitude" htmlFor="latitude">
                <Input
                  id="latitude"
                  inputMode="decimal"
                  value={f.latitude}
                  placeholder="24.2929"
                  onChange={(e) => {
                    // Google Maps copies "24.2929, 10.9334": fill both fields at once.
                    const pair = e.target.value.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
                    if (pair) setF((prev) => ({ ...prev, latitude: pair[1], longitude: pair[2] }));
                    else set("latitude", e.target.value);
                  }}
                />
              </Field>
              <Field label="Longitude" htmlFor="longitude">
                <Input id="longitude" inputMode="decimal" value={f.longitude} placeholder="10.9334" onChange={(e) => set("longitude", e.target.value)} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Hint>Clic droit sur Google Maps pour copier la position, puis collez-la dans Latitude : les deux champs se remplissent.</Hint>
              {mapsUrl ? (
                <Button type="button" variant="ghost" size="sm" asChild>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                    <MapPin /> Vérifier sur Google Maps
                  </a>
                </Button>
              ) : null}
            </div>
          </Panel>

          <SaveBar
            form={FORM_ID}
            dirty={dirty}
            saving={saving}
            isNew={!program}
            saveLabel={program ? "Enregistrer" : "Créer le voyage"}
            onDiscard={() => setF(baseline)}
          />
        </form>
      </div>
      {dialog}
    </>
  );
}
