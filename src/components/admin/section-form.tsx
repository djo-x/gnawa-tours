"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createSection, updateSection } from "@/app/admin/actions/sections";
import { Field, Hint, LiveBadge, PageHeader, Panel, SaveBar, Switch, useConfirm, useLeaveWarning } from "@/components/admin/kit";
import { ImageField, ImageList, MoveButtons, RemoveButton, move } from "@/components/admin/fields";
import { KIND_ICON } from "@/components/admin/sections-list";
import { KINDS, SHOWS_SUBTITLE, USES_BACKGROUND, kindOf, layoutFor, type SectionKind } from "@/lib/section-kinds";
import { slugify } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { DynamicSection } from "@/types/section";

// The icon of a card is no longer edited or shown, but a stored value is kept.
type GridCard = { icon?: string; title: string; description: string };
type FaqItem = { q: string; a: string };
type Quote = { name: string; location: string; text: string; rating: number };

interface State {
  kind: SectionKind;
  photoLeft: boolean;
  title: string;
  subtitle: string;
  nav_title: string;
  section_key: string;
  is_visible: boolean;
  background_image: string;
  text: string;
  image: string;
  cards: GridCard[];
  items: FaqItem[];
  images: string[];
  captions: string[];
  quotes: Quote[];
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

function toState(section: DynamicSection | null, kind: SectionKind): State {
  const c = (section?.content ?? {}) as Record<string, unknown>;
  const images = list<unknown>(c.images).map(str);
  const caps = list<unknown>(c.captions).map(str);
  return {
    kind,
    photoLeft: section ? section.layout_type !== "text-left" : true,
    title: section?.title ?? "",
    subtitle: section?.subtitle ?? "",
    nav_title: section?.nav_title ?? "",
    section_key: section?.section_key ?? "",
    is_visible: section?.is_visible ?? true,
    background_image: section?.background_image ?? "",
    text: str(c.text),
    image: str(c.image),
    cards: list<GridCard>(c.cards).map((x) => ({ ...(x?.icon ? { icon: x.icon } : {}), title: str(x?.title), description: str(x?.description) })),
    items: list<FaqItem>(c.items).map((x) => ({ q: str(x?.q), a: str(x?.a) })),
    images,
    captions: images.map((_, i) => caps[i] ?? ""),
    quotes: list<Quote>(c.quotes).map((q) => ({
      name: str(q?.name),
      location: str(q?.location),
      text: str(q?.text),
      rating: Number(q?.rating) || 5,
    })),
  };
}

function toContent(f: State, previous: Record<string, unknown>): Record<string, unknown> {
  switch (f.kind) {
    case "centered":
    case "side":
      return f.image.trim() ? { text: f.text, image: f.image.trim() } : { text: f.text };
    case "map":
      // An image saved by the old admin is kept, though the map design does not show it.
      return typeof previous.image === "string" && previous.image ? { text: f.text, image: previous.image } : { text: f.text };
    case "grid":
      return {
        cards: f.cards
          .filter((c) => c.title.trim() || c.description.trim())
          .map((c) => ({ ...(c.icon ? { icon: c.icon } : {}), title: c.title.trim(), description: c.description.trim() })),
      };
    case "faq":
      return { items: f.items.map((q) => ({ q: q.q.trim(), a: q.a.trim() })).filter((q) => q.q) };
    case "gallery": {
      const keep = f.images.map((u, i) => [u.trim(), f.captions[i] ?? ""] as const).filter(([u]) => u);
      return { text: f.text, images: keep.map(([u]) => u), captions: keep.map(([, c]) => c) };
    }
    case "reviews":
      // Always saved, even empty: the site then hides the section.
      return {
        quotes: f.quotes
          .filter((q) => q.text.trim())
          .map((q) => ({ name: q.name.trim(), location: q.location.trim(), text: q.text.trim(), rating: q.rating || 5 })),
      };
  }
}

function Stars({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} sur 5`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 hover:bg-secondary"
        >
          <Star className={cn("size-4", n <= value ? "fill-amber-400 text-amber-400" : "text-stone-300")} />
        </button>
      ))}
    </div>
  );
}

/** Step one of a new section: pick what it is. */
function KindPicker({ onPick }: { onPick: (k: SectionKind) => void }) {
  return (
    <>
      <PageHeader back={{ href: "/admin/sections", label: "Page d’accueil" }} title="Nouvelle section" description="Choisissez le type de section. Vous écrirez son contenu juste après." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(KINDS) as SectionKind[]).map((k) => {
          const Icon = KIND_ICON[k];
          return (
            <button
              key={k}
              type="button"
              onClick={() => onPick(k)}
              className="group flex flex-col items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-colors hover:border-stone-400"
            >
              <span className="flex size-9 items-center justify-center rounded-md bg-brand-soft text-brand">
                <Icon className="size-4" />
              </span>
              <span>
                <span className="block font-medium">{KINDS[k].label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{KINDS[k].description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

const FORM_ID = "section-form";

export function SectionEditor({ section }: { section: DynamicSection | null }) {
  const [kind, setKind] = useState<SectionKind | null>(section ? kindOf(section) : null);
  if (!kind) return <KindPicker onPick={setKind} />;
  return <SectionForm section={section} kind={kind} />;
}

function SectionForm({ section, kind }: { section: DynamicSection | null; kind: SectionKind }) {
  const router = useRouter();
  const initial = useMemo(() => toState(section, kind), [section, kind]);
  const [baseline, setBaseline] = useState(initial);
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [navTouched, setNavTouched] = useState(Boolean(section));
  const [keyTouched, setKeyTouched] = useState(Boolean(section));
  const [advanced, setAdvanced] = useState(false);
  const { confirm, dialog } = useConfirm();
  const dirty = JSON.stringify(f) !== JSON.stringify(baseline);
  useLeaveWarning(dirty);

  const set = <K extends keyof State>(k: K, v: State[K]) => setF((p) => ({ ...p, [k]: v }));
  const previous = (section?.content ?? {}) as Record<string, unknown>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const title = f.title.trim();
    const data = {
      section_key: slugify(f.section_key || title) || `section-${Date.now()}`,
      title,
      nav_title: f.nav_title.trim() || title,
      subtitle: f.subtitle.trim(),
      content: toContent(f, previous),
      layout_type: layoutFor(f.kind, f.photoLeft),
      background_image: f.background_image.trim(),
      is_visible: f.is_visible,
      display_order: section?.display_order ?? 0,
    };
    setSaving(true);
    let res: { error?: string; id?: string };
    try {
      res = section ? await updateSection(section.id, data) : await createSection(data);
    } catch {
      res = { error: "Vérifiez que le titre est rempli." };
    }
    setSaving(false);
    if (res.error) {
      toast.error("La section n’a pas été enregistrée.", { description: res.error });
      return;
    }
    setBaseline(f);
    if (!section && res.id) {
      toast.success("Section créée");
      router.replace(`/admin/sections/${res.id}`);
      return;
    }
    toast.success("Modifications enregistrées", { description: f.is_visible ? "La page d’accueil est à jour." : undefined });
    router.refresh();
  }

  const leave = async (e: React.MouseEvent) => {
    if (!dirty) return;
    e.preventDefault();
    const ok = await confirm({
      title: "Quitter sans enregistrer ?",
      description: "Les modifications de cette section seront perdues.",
      confirmLabel: "Quitter sans enregistrer",
      cancelLabel: "Rester",
      danger: true,
    });
    if (ok) router.push("/admin/sections");
  };

  const Icon = KIND_ICON[f.kind];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/sections", label: "Page d’accueil", onClick: leave }}
        title={f.title.trim() || (section ? "Sans titre" : `Nouvelle section : ${KINDS[f.kind].label.toLowerCase()}`)}
        badge={section ? <LiveBadge live={baseline.is_visible} on="Affichée" off="Masquée" /> : null}
        description={
          <span className="inline-flex items-center gap-1.5">
            <Icon className="size-3.5" /> {KINDS[f.kind].label}
          </span>
        }
        actions={
          section && baseline.is_visible ? (
            <Button variant="outline" asChild>
              <a href={`/#${section.section_key}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Voir sur le site
              </a>
            </Button>
          ) : null
        }
      />

      <form id={FORM_ID} onSubmit={save} className="space-y-6">
        <Panel>
          <Switch
            id="is_visible"
            checked={f.is_visible}
            onChange={(v) => set("is_visible", v)}
            label="Affichée sur la page d’accueil"
            description={f.is_visible ? "Les visiteurs voient cette section." : "Cachée. Son contenu est gardé."}
          />
        </Panel>

        <Panel title="Titre">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Titre de la section" htmlFor="title">
              <Input
                id="title"
                required
                value={f.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setF((p) => ({
                    ...p,
                    title,
                    nav_title: navTouched ? p.nav_title : title,
                    section_key: keyTouched ? p.section_key : slugify(title),
                  }));
                }}
              />
            </Field>
            <Field label="Nom dans le menu" htmlFor="nav_title" hint="Court, pour le menu en haut du site.">
              <Input
                id="nav_title"
                value={f.nav_title}
                placeholder={f.title}
                onChange={(e) => {
                  setNavTouched(true);
                  set("nav_title", e.target.value);
                }}
              />
            </Field>
          </div>
          {SHOWS_SUBTITLE.includes(f.kind) ? (
            <Field label="Sous-titre" htmlFor="subtitle" optional hint="Une ligne sous le titre.">
              <Input id="subtitle" value={f.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
            </Field>
          ) : null}
        </Panel>

        {/* ---------- content, by kind ---------- */}

        {f.kind === "centered" || f.kind === "side" ? (
          <Panel title="Contenu">
            <div className={cn("grid gap-6", f.kind === "side" && "md:grid-cols-[1.2fr_1fr]")}>
              <Field label="Texte" htmlFor="text" hint="Chaque ligne devient un paragraphe.">
                <Textarea id="text" rows={8} value={f.text} onChange={(e) => set("text", e.target.value)} />
              </Field>
              <div className="space-y-4">
                <Field label={f.kind === "side" ? "Grande photo" : "Photo sous le texte"} optional={f.kind === "centered"}>
                  <ImageField value={f.image} onChange={(v) => set("image", v)} label="photo de la section" />
                </Field>
                {f.kind === "side" ? (
                  <Field label="Place de la photo">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { left: true, label: "À gauche" },
                        { left: false, label: "À droite" },
                      ].map((o) => (
                        <button
                          key={o.label}
                          type="button"
                          aria-pressed={f.photoLeft === o.left}
                          onClick={() => set("photoLeft", o.left)}
                          className={cn(
                            "flex items-center gap-2 rounded-md border p-2 text-sm transition-colors",
                            f.photoLeft === o.left ? "border-stone-900 bg-stone-50 font-medium" : "hover:bg-secondary/60"
                          )}
                        >
                          <span className={cn("flex h-6 w-10 overflow-hidden rounded-sm border", !o.left && "flex-row-reverse")}>
                            <span className="w-3/5 bg-stone-400" />
                            <span className="flex-1 bg-white" />
                          </span>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </Field>
                ) : null}
              </div>
            </div>
          </Panel>
        ) : null}

        {f.kind === "map" ? (
          <Panel title="Contenu">
            <Field label="Texte à côté de la carte" htmlFor="text" hint="Chaque ligne devient un paragraphe.">
              <Textarea id="text" rows={7} value={f.text} onChange={(e) => set("text", e.target.value)} />
            </Field>
            <Hint className="rounded-md bg-secondary/60 p-3">
              Les points de la carte viennent des voyages en ligne qui ont une position (page du voyage, « Position sur la carte »). La ville de
              départ se change dans Paramètres.
            </Hint>
          </Panel>
        ) : null}

        {f.kind === "grid" ? (
          <Panel title="Blocs" description="Chaque bloc a un titre court et une ou deux phrases." bodyClassName="space-y-3">
            {f.cards.map((c, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <span className="w-6 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                  <Input
                    value={c.title}
                    placeholder="Titre"
                    aria-label={`Titre du bloc ${i + 1}`}
                    className="font-medium"
                    onChange={(e) => set("cards", f.cards.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  />
                  <MoveButtons index={i} count={f.cards.length} label={`le bloc ${i + 1}`} onMove={(a, b) => set("cards", move(f.cards, a, b))} />
                  <RemoveButton label={`Supprimer le bloc ${i + 1}`} onClick={() => set("cards", f.cards.filter((_, j) => j !== i))} />
                </div>
                <Textarea
                  rows={2}
                  value={c.description}
                  placeholder="Texte"
                  aria-label={`Texte du bloc ${i + 1}`}
                  onChange={(e) => set("cards", f.cards.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set("cards", [...f.cards, { title: "", description: "" }])}>
              <Plus /> Ajouter un bloc
            </Button>
          </Panel>
        ) : null}

        {f.kind === "faq" ? (
          <Panel title="Questions" bodyClassName="space-y-3">
            {f.items.length === 0 ? <Hint>Aucune question : la section ne s’affiche pas.</Hint> : null}
            {f.items.map((q, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <Input
                    value={q.q}
                    placeholder="Question"
                    aria-label={`Question ${i + 1}`}
                    className="font-medium"
                    onChange={(e) => set("items", f.items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                  />
                  <MoveButtons index={i} count={f.items.length} label={`la question ${i + 1}`} onMove={(a, b) => set("items", move(f.items, a, b))} />
                  <RemoveButton label={`Supprimer la question ${i + 1}`} onClick={() => set("items", f.items.filter((_, j) => j !== i))} />
                </div>
                <Textarea
                  rows={3}
                  value={q.a}
                  placeholder="Réponse"
                  aria-label={`Réponse ${i + 1}`}
                  onChange={(e) => set("items", f.items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set("items", [...f.items, { q: "", a: "" }])}>
              <Plus /> Ajouter une question
            </Button>
          </Panel>
        ) : null}

        {f.kind === "gallery" ? (
          <Panel title="Photos" description="Les 6 premières s’affichent, les autres avec « Voir les photos ». Les légendes apparaissent quand la photo est ouverte en grand.">
            <Field label="Texte d’introduction" htmlFor="text" optional>
              <Textarea id="text" rows={2} value={f.text} onChange={(e) => set("text", e.target.value)} />
            </Field>
            <ImageList
              urls={f.images}
              onChange={(v) => set("images", v)}
              captions={f.captions}
              onCaptionsChange={(v) => set("captions", v)}
              label="galerie"
            />
          </Panel>
        ) : null}

        {f.kind === "reviews" ? (
          <Panel title="Avis" description="Tous les avis s’affichent côte à côte, trois à la fois sur ordinateur. Un avis long est coupé avec « Lire la suite » : vous pouvez coller le texte complet." bodyClassName="space-y-3">
            {f.quotes.length === 0 ? <Hint>Aucun avis : la section ne s’affiche pas.</Hint> : null}
            {f.quotes.map((q, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-1">
                  <Input
                    value={q.name}
                    placeholder="Nom"
                    aria-label={`Nom ${i + 1}`}
                    className="max-w-[14rem] font-medium"
                    onChange={(e) => set("quotes", f.quotes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  />
                  <Input
                    value={q.location}
                    placeholder="Ville ou séjour"
                    aria-label={`Ville ${i + 1}`}
                    className="max-w-[12rem]"
                    onChange={(e) => set("quotes", f.quotes.map((x, j) => (j === i ? { ...x, location: e.target.value } : x)))}
                  />
                  <Stars value={q.rating} label={`Note de l’avis ${i + 1}`} onChange={(n) => set("quotes", f.quotes.map((x, j) => (j === i ? { ...x, rating: n } : x)))} />
                  <span className="ml-auto flex">
                    <MoveButtons index={i} count={f.quotes.length} label={`l’avis ${i + 1}`} onMove={(a, b) => set("quotes", move(f.quotes, a, b))} />
                    <RemoveButton label={`Supprimer l’avis ${i + 1}`} onClick={() => set("quotes", f.quotes.filter((_, j) => j !== i))} />
                  </span>
                </div>
                <Textarea
                  rows={3}
                  value={q.text}
                  placeholder="Ce que le voyageur a dit"
                  aria-label={`Texte de l’avis ${i + 1}`}
                  onChange={(e) => set("quotes", f.quotes.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set("quotes", [...f.quotes, { name: "", location: "", text: "", rating: 5 }])}>
              <Plus /> Ajouter un avis
            </Button>
          </Panel>
        ) : null}

        {USES_BACKGROUND.includes(f.kind) ? (
          <Panel title="Photo de fond" description="Derrière toute la section. Sans photo, celle du design est utilisée.">
            <div className="max-w-md">
              <ImageField value={f.background_image} onChange={(v) => set("background_image", v)} label="photo de fond" emptyText="Photo du design" />
            </div>
          </Panel>
        ) : null}

        <div className="rounded-xl border bg-card">
          <button
            type="button"
            onClick={() => setAdvanced((a) => !a)}
            aria-expanded={advanced}
            className="flex w-full items-center justify-between px-5 py-3 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Réglages avancés
            <ChevronDown className={cn("size-4 transition-transform", advanced && "rotate-180")} />
          </button>
          {advanced ? (
            <div className="grid gap-4 border-t p-5 md:grid-cols-2">
              <Field label="Type de section" htmlFor="kind" hint="Changer de type garde le titre, mais seuls les champs du nouveau type sont enregistrés.">
                <Select value={f.kind} onValueChange={(v) => set("kind", v as SectionKind)}>
                  <SelectTrigger id="kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(KINDS) as SectionKind[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {KINDS[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Identifiant" htmlFor="section_key" hint={`Sert au lien du menu : /#${f.section_key || "…"}. À changer seulement si vous savez pourquoi.`}>
                <Input
                  id="section_key"
                  value={f.section_key}
                  onChange={(e) => {
                    setKeyTouched(true);
                    set("section_key", e.target.value);
                  }}
                  onBlur={() => set("section_key", slugify(f.section_key))}
                />
              </Field>
            </div>
          ) : null}
        </div>

        <SaveBar
          form={FORM_ID}
          dirty={dirty}
          saving={saving}
          isNew={!section}
          saveLabel={section ? "Enregistrer" : "Créer la section"}
          onDiscard={() => setF(baseline)}
        />
      </form>
      {dialog}
    </>
  );
}
