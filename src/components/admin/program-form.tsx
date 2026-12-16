"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createProgram, updateProgram } from "@/app/admin/actions/programs";
import type { Difficulty, Program } from "@/types/program";
import type { ProgramInput } from "@/lib/program-schema";
import { slugify } from "@/lib/site";
import { Hint, ImageField, ImageList, MoveButtons, Part, StringList, move } from "@/components/admin/fields";

interface ProgramFormProps {
  program?: Program | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CLOSE_WARNING = "Des modifications ne sont pas enregistrées. Fermer quand même ?";

export function ProgramForm({ program, open, onOpenChange }: ProgramFormProps) {
  const formKey = `${program?.id ?? "new"}-${open ? "open" : "closed"}`;
  const dirtyRef = useRef(false);

  const requestClose = (next: boolean) => {
    if (!next && dirtyRef.current && !window.confirm(CLOSE_WARNING)) return;
    if (!next) dirtyRef.current = false;
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={requestClose}>
      <DialogContent className="glass-panel max-h-[90vh] max-w-4xl overflow-y-auto border-gold/25">
        <DialogHeader>
          <DialogTitle>{program ? "Modifier le programme" : "Nouveau programme"}</DialogTitle>
          <DialogDescription>Tout ce qui s’affiche sur la page du voyage se modifie ici.</DialogDescription>
        </DialogHeader>
        <ProgramFormFields
          key={formKey}
          program={program}
          onDirtyChange={(d) => (dirtyRef.current = d)}
          onCancel={() => requestClose(false)}
          onSaved={() => {
            dirtyRef.current = false;
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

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

function ProgramFormFields({
  program,
  onDirtyChange,
  onCancel,
  onSaved,
}: {
  program?: Program | null;
  onDirtyChange: (dirty: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const initial = useMemo(() => toFormState(program), [program]);
  const [f, setF] = useState<FormState>(initial);
  const [loading, setLoading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(program));
  const dirty = useMemo(() => JSON.stringify(f) !== JSON.stringify(initial), [f, initial]);

  useEffect(() => {
    onDirtyChange(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirtyChange]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const setDay = (i: number, patch: Partial<Day>) =>
    set("itinerary", f.itinerary.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const payload = toPayload(f);
    const result = program ? await updateProgram(program.id, payload) : await createProgram(payload);
    setLoading(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(program ? "Programme mis à jour" : "Programme créé");
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Part title="Essentiel">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              required
              value={f.title}
              onChange={(e) => {
                const title = e.target.value;
                setF((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }));
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug">Identifiant dans l’adresse (slug) *</Label>
            <Input
              id="slug"
              required
              value={f.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value);
              }}
              onBlur={() => set("slug", slugify(f.slug))}
            />
            <Hint>Adresse de la page : /voyages/{f.slug || "…"}</Hint>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" rows={6} value={f.description} onChange={(e) => set("description", e.target.value)} />
          <Hint>La première ligne s’affiche en grand et sur la carte du voyage. Les lignes suivantes forment les paragraphes.</Hint>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="duration">Durée *</Label>
            <Input id="duration" required value={f.duration} placeholder="6 jours / 5 nuits" onChange={(e) => set("duration", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="difficulty">Difficulté</Label>
            <Select value={f.difficulty} onValueChange={(v) => set("difficulty", v as Difficulty)}>
              <SelectTrigger id="difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Facile</SelectItem>
                <SelectItem value="moderate">Modéré</SelectItem>
                <SelectItem value="challenging">Difficile</SelectItem>
                <SelectItem value="expert">Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="display_order">Ordre d’affichage</Label>
            <Input id="display_order" type="number" value={f.display_order} onChange={(e) => set("display_order", e.target.value)} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notice">Avertissement</Label>
          <Textarea id="notice" rows={2} value={f.notice} onChange={(e) => set("notice", e.target.value)} />
          <Hint>Affiché dans un cadre sous la description. Vide = pas de cadre.</Hint>
        </div>
        <div className="space-y-2">
          <Label>Points forts</Label>
          <StringList items={f.highlights} onChange={(v) => set("highlights", v)} addLabel="Ajouter un point fort" itemLabel="point fort" />
        </div>
        <div className="space-y-2">
          <Label>En bref</Label>
          <Hint>Lignes ajoutées sous Durée et Difficulté, par exemple « Transport : 4x4 avec guides locaux ».</Hint>
          {f.facts.map((fact, i) => (
            <div key={i} className="flex gap-1">
              <Input
                value={fact.label}
                placeholder="Libellé"
                aria-label={`Libellé ${i + 1}`}
                className="max-w-[12rem]"
                onChange={(e) => set("facts", f.facts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
              />
              <Input
                value={fact.value}
                placeholder="Valeur"
                aria-label={`Valeur ${i + 1}`}
                onChange={(e) => set("facts", f.facts.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
              />
              <MoveButtons index={i} count={f.facts.length} label={`la ligne ${i + 1}`} onMove={(a, b) => set("facts", move(f.facts, a, b))} />
              <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer la ligne ${i + 1}`} onClick={() => set("facts", f.facts.filter((_, j) => j !== i))}>
                <Trash2 size={16} />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => set("facts", [...f.facts, { label: "", value: "" }])}>
            <Plus size={16} className="mr-1" /> Ajouter une ligne
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_published"
            checked={f.is_published}
            onChange={(e) => set("is_published", e.target.checked)}
            className="h-4 w-4"
          />
          <Label htmlFor="is_published">Publié sur le site</Label>
        </div>
      </Part>

      <Part title="Prix et dates">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price_eur">Prix (EUR)</Label>
            <Input id="price_eur" type="number" min="0" step="1" value={f.price_eur} onChange={(e) => set("price_eur", e.target.value)} />
            <Hint>Vide = Prix sur demande. Affiché aux visiteurs hors d’Algérie.</Hint>
          </div>
          <div className="space-y-2">
            <Label htmlFor="price_dzd">Prix (DZD)</Label>
            <Input id="price_dzd" type="number" min="0" step="1" value={f.price_dzd} onChange={(e) => set("price_dzd", e.target.value)} />
            <Hint>Vide = Prix sur demande. Affiché aux visiteurs en Algérie.</Hint>
          </div>
          <div className="space-y-2">
            <Label htmlFor="start_date">Date de début</Label>
            <Input id="start_date" type="date" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} />
            <Hint>Vide = Dates sur demande.</Hint>
          </div>
          <div className="space-y-2">
            <Label htmlFor="end_date">Date de fin</Label>
            <Input id="end_date" type="date" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} />
          </div>
        </div>
      </Part>

      <Part title="Photos">
        <div className="space-y-2">
          <Label>Photo de couverture</Label>
          <ImageField value={f.cover_image} onChange={(v) => set("cover_image", v)} label="photo de couverture" previewClassName="h-40 w-full" />
          <Hint>En plein écran en haut de la page, et sur la carte du voyage.</Hint>
        </div>
        <div className="space-y-2">
          <Label>En images (galerie)</Label>
          <ImageList urls={f.gallery_urls} onChange={(v) => set("gallery_urls", v)} label="galerie" />
        </div>
      </Part>

      <Part title="Jour par jour">
        {f.itinerary.length === 0 ? <p className="text-sm text-muted-foreground">Aucun jour pour le moment.</p> : null}
        {f.itinerary.map((d, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-border/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-heading text-lg">Jour {i + 1}</h4>
              <div className="flex">
                <MoveButtons index={i} count={f.itinerary.length} label={`le jour ${i + 1}`} onMove={(a, b) => set("itinerary", move(f.itinerary, a, b))} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Supprimer le jour ${i + 1}`}
                  onClick={() => set("itinerary", f.itinerary.filter((_, j) => j !== i))}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor={`day-${i}-title`}>Titre</Label>
                  <Input id={`day-${i}-title`} value={d.title} onChange={(e) => setDay(i, { title: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`day-${i}-desc`}>Étapes</Label>
                  <Textarea id={`day-${i}-desc`} rows={4} value={d.description} onChange={(e) => setDay(i, { description: e.target.value })} />
                  <Hint>Une ligne = une étape</Hint>
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`day-${i}-night`}>Où dort-on ?</Label>
                  <Input id={`day-${i}-night`} value={d.night} placeholder="Dîner et bivouac" onChange={(e) => setDay(i, { night: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Photo du jour</Label>
                <ImageField
                  value={d.image}
                  onChange={(v) => setDay(i, { image: v })}
                  label={`photo du jour ${i + 1}`}
                  emptyText="La couverture sera utilisée"
                  previewClassName="h-36 w-full"
                />
              </div>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => set("itinerary", [...f.itinerary, { title: "", description: "", night: "", image: "" }])}
        >
          <Plus size={16} className="mr-1" /> Ajouter un jour
        </Button>
      </Part>

      <Part title="Inclus et sac">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Tout est compris</Label>
            <StringList items={f.included} onChange={(v) => set("included", v)} addLabel="Ajouter" itemLabel="élément inclus" />
          </div>
          <div className="space-y-2">
            <Label>Dans votre sac</Label>
            <StringList items={f.packing} onChange={(v) => set("packing", v)} addLabel="Ajouter" itemLabel="élément du sac" />
          </div>
        </div>
      </Part>

      <Part title="Questions" hint="Le bloc « Bon à savoir » de la page du voyage.">
        {f.faq.map((q, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border/70 p-3">
            <div className="flex gap-1">
              <Input
                value={q.q}
                placeholder="Question"
                aria-label={`Question ${i + 1}`}
                onChange={(e) => set("faq", f.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
              />
              <MoveButtons index={i} count={f.faq.length} label={`la question ${i + 1}`} onMove={(a, b) => set("faq", move(f.faq, a, b))} />
              <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer la question ${i + 1}`} onClick={() => set("faq", f.faq.filter((_, j) => j !== i))}>
                <Trash2 size={16} />
              </Button>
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
        <Button type="button" variant="outline" onClick={() => set("faq", [...f.faq, { q: "", a: "" }])}>
          <Plus size={16} className="mr-1" /> Ajouter une question
        </Button>
      </Part>

      <Part title="Carte" hint="Position du point sur la carte de l’accueil. Optionnel : sans position, le voyage n’apparaît pas sur la carte.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="latitude">Latitude</Label>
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
          </div>
          <div className="space-y-2">
            <Label htmlFor="longitude">Longitude</Label>
            <Input id="longitude" inputMode="decimal" value={f.longitude} placeholder="10.9334" onChange={(e) => set("longitude", e.target.value)} />
          </div>
        </div>
        <Hint>Clic droit sur Google Maps pour copier la position</Hint>
      </Part>

      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-border/70 bg-background/95 py-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Enregistrement..." : program ? "Mettre à jour" : "Créer"}
        </Button>
      </div>
    </form>
  );
}
