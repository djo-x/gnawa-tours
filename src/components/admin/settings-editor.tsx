"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Music2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, Panel, SaveBar, Switch, useLeaveWarning } from "@/components/admin/kit";
import { ImageField, RemoveButton } from "@/components/admin/fields";
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog";
import { useMediaLibrary } from "@/hooks/use-media-library";
import { updateSiteSetting } from "@/app/admin/actions/settings";
import { toWhatsAppNumber } from "@/lib/site";

export type SettingsForm = {
  site_name: string;
  site_logo: string;
  whatsapp_number: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  instagram_url: string;
  departure_city: string;
  ambient_music_enabled: boolean;
  ambient_music_tracks: string[];
};

/** Value stored for each key: empty optional texts become null. */
function stored(key: keyof SettingsForm, f: SettingsForm): unknown {
  switch (key) {
    case "site_logo":
    case "instagram_url":
      return f[key].trim() || null;
    case "whatsapp_number":
      return toWhatsAppNumber(f.whatsapp_number);
    case "departure_city":
      return f.departure_city.trim() || "Alger";
    case "site_name":
      return f.site_name.trim() || "Gnaoua Tours";
    case "contact_phone":
    case "contact_email":
    case "address":
      return f[key].trim();
    default:
      return f[key];
  }
}

const FORM_ID = "settings-form";

export function SettingsEditor({ initial }: { initial: SettingsForm }) {
  const router = useRouter();
  const [baseline, setBaseline] = useState(initial);
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const { media, loading, refresh } = useMediaLibrary();
  const dirty = JSON.stringify(f) !== JSON.stringify(baseline);
  useLeaveWarning(dirty);
  const set = <K extends keyof SettingsForm>(k: K, v: SettingsForm[K]) => setF((p) => ({ ...p, [k]: v }));

  const wa = toWhatsAppNumber(f.whatsapp_number);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const changed = (Object.keys(f) as (keyof SettingsForm)[]).filter((k) => JSON.stringify(f[k]) !== JSON.stringify(baseline[k]));
    if (!changed.length) return;
    setSaving(true);
    const results = await Promise.all(changed.map((k) => updateSiteSetting(k, stored(k, f))));
    setSaving(false);
    const failed = results.find((r) => r.error);
    if (failed) {
      toast.error("Certains réglages n’ont pas été enregistrés.", { description: failed.error });
      return;
    }
    const next = { ...f, whatsapp_number: wa || f.whatsapp_number };
    setF(next);
    setBaseline(next);
    toast.success("Paramètres enregistrés", { description: "Le site est à jour." });
    router.refresh();
  }

  return (
    <>
      <PageHeader title="Paramètres" description="Les informations de l’agence, utilisées partout sur le site." />

      <form id={FORM_ID} onSubmit={save} className="space-y-6">
        <Panel title="Réservations sur WhatsApp" description="Le formulaire du site ouvre une conversation avec ce numéro.">
          <Field
            label="Numéro WhatsApp"
            htmlFor="whatsapp"
            hint={
              wa
                ? `Les messages partiront vers +${wa}. Un numéro local comme 0796 65 52 62 est converti automatiquement.`
                : "Indicatif du pays puis le numéro, par exemple 213 796 65 52 62."
            }
          >
            <div className="flex gap-2">
              <Input id="whatsapp" inputMode="tel" value={f.whatsapp_number} onChange={(e) => set("whatsapp_number", e.target.value)} placeholder="213 796 65 52 62" className="max-w-xs" />
              {wa ? (
                <Button type="button" variant="outline" asChild>
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Tester
                  </a>
                </Button>
              ) : null}
            </div>
          </Field>
        </Panel>

        <Panel title="Coordonnées" description="Affichées en bas de chaque page du site.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Téléphone" htmlFor="contact_phone">
              <Input id="contact_phone" inputMode="tel" value={f.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} placeholder="+213 796 65 52 62" />
            </Field>
            <Field label="E-mail" htmlFor="contact_email" optional>
              <Input id="contact_email" type="email" value={f.contact_email} onChange={(e) => set("contact_email", e.target.value)} placeholder="contact@gnaoua.tours" />
            </Field>
            <Field label="Adresse" htmlFor="address" optional>
              <Input id="address" value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Alger et Djanet, Algérie" />
            </Field>
            <Field label="Instagram" htmlFor="instagram_url" optional>
              <Input id="instagram_url" type="url" value={f.instagram_url} onChange={(e) => set("instagram_url", e.target.value)} placeholder="https://www.instagram.com/…" />
            </Field>
          </div>
        </Panel>

        <Panel title="Identité">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Nom de l’agence" htmlFor="site_name" hint="Dans l’onglet du navigateur, le menu et le bas de page.">
                <Input id="site_name" value={f.site_name} onChange={(e) => set("site_name", e.target.value)} />
              </Field>
              <Field label="Ville de départ" htmlFor="departure_city" hint="Point de départ sur la carte, et texte sous « Nos voyages ».">
                <Input id="departure_city" value={f.departure_city} onChange={(e) => set("departure_city", e.target.value)} />
              </Field>
            </div>
            <Field label="Logo" optional hint="À côté du nom, en haut à gauche du site. Un fichier PNG ou SVG sur fond transparent est idéal.">
              <ImageField value={f.site_logo} onChange={(v) => set("site_logo", v)} label="logo" previewClassName="h-28 w-full" fit="contain" emptyText="Pas de logo" />
            </Field>
          </div>
        </Panel>

        <Panel title="Musique d’ambiance" description="Un petit bouton en bas de l’écran permet au visiteur de lancer la musique. Elle ne démarre jamais toute seule.">
          <Switch
            id="music"
            checked={f.ambient_music_enabled}
            onChange={(v) => set("ambient_music_enabled", v)}
            label="Proposer la musique sur le site"
            description={f.ambient_music_tracks.length ? `${f.ambient_music_tracks.length} morceau${f.ambient_music_tracks.length > 1 ? "x" : ""}, joués au hasard.` : "Ajoutez au moins un morceau."}
          />
          <div className="space-y-2">
            {f.ambient_music_tracks.map((url, i) => (
              <div key={`${url}-${i}`} className="flex items-center gap-2 rounded-lg border p-2 pl-3">
                <Music2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-sm">{decodeURIComponent(url.split("/").pop() ?? url)}</span>
                <audio controls preload="none" src={url} className="hidden h-8 sm:block" />
                <RemoveButton label={`Retirer le morceau ${i + 1}`} onClick={() => set("ambient_music_tracks", f.ambient_music_tracks.filter((_, j) => j !== i))} />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                setPicked([]);
                setPickerOpen(true);
                await refresh();
              }}
            >
              <Plus /> Ajouter des morceaux
            </Button>
          </div>
        </Panel>

        <SaveBar form={FORM_ID} dirty={dirty} saving={saving} onDiscard={() => setF(baseline)} />
      </form>

      <MediaLibraryDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        media={media}
        loading={loading}
        onRefresh={refresh}
        multiple
        fileKind="audio"
        selectedUrls={picked}
        onToggleSelect={(url) => setPicked((p) => (p.includes(url) ? p.filter((u) => u !== url) : [...p, url]))}
        onConfirm={() => {
          set("ambient_music_tracks", Array.from(new Set([...f.ambient_music_tracks, ...picked])));
          setPickerOpen(false);
        }}
        title="Ajouter des morceaux"
      />
    </>
  );
}
