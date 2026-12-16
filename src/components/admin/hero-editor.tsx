"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sunrise } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Panel, useLeaveWarning } from "@/components/admin/kit";
import { ImageField } from "@/components/admin/fields";
import { updateHeroSettings } from "@/app/admin/actions/settings";
import type { HeroSettings } from "@/types/section";

type HeroForm = { headline: string; subheadline: string; cta_text: string; background_image: string; overlay_opacity: number };

/** The big banner at the top of the home page. */
export function HeroEditor({ hero }: { hero: HeroSettings }) {
  const router = useRouter();
  const initial = useMemo<HeroForm>(
    () => ({
      headline: hero.headline,
      subheadline: hero.subheadline,
      cta_text: hero.cta_text,
      background_image: hero.background_image ?? "",
      overlay_opacity: hero.overlay_opacity,
    }),
    [hero]
  );
  const [baseline, setBaseline] = useState(initial);
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(baseline);
  useLeaveWarning(dirty);
  const set = <K extends keyof HeroForm>(k: K, v: HeroForm[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateHeroSettings({ ...f, background_image: f.background_image.trim() });
    setSaving(false);
    if (res.error) {
      toast.error("Le bandeau n’a pas été enregistré.", { description: res.error });
      return;
    }
    setBaseline(f);
    toast.success("Bandeau enregistré", { description: "La page d’accueil est à jour." });
    router.refresh();
  }

  return (
    <form onSubmit={save}>
      <Panel
        title="Bandeau principal"
        description="Le grand titre en haut de la page, avec son bouton."
        actions={
          dirty || saving ? (
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => setF(baseline)} disabled={saving}>
                Annuler
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : null}
                Enregistrer
              </Button>
            </>
          ) : null
        }
      >
        <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <Field label="Grand titre" htmlFor="headline">
              <Textarea id="headline" rows={2} value={f.headline} onChange={(e) => set("headline", e.target.value)} className="text-base font-medium" />
            </Field>
            <Field label="Texte sous le titre" htmlFor="subheadline">
              <Textarea id="subheadline" rows={2} value={f.subheadline} onChange={(e) => set("subheadline", e.target.value)} />
            </Field>
            <Field label="Texte du bouton" htmlFor="cta_text" hint="Le bouton descend vers « Nos voyages ».">
              <Input id="cta_text" value={f.cta_text} onChange={(e) => set("cta_text", e.target.value)} />
            </Field>
          </div>
          <div className="space-y-4">
            <Field
              label="Image de fond"
              hint={f.background_image ? "Retirez la photo pour revenir au lever de soleil animé." : "Sans photo, le site montre le lever de soleil animé sur les dunes."}
            >
              {f.background_image ? (
                <ImageField value={f.background_image} onChange={(v) => set("background_image", v)} label="image de fond du bandeau" />
              ) : (
                <div className="space-y-2">
                  <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(180deg,#5b4a8b_0%,#c98aa0_45%,#e8a46a_70%,#7a3a24_100%)] text-white">
                    <Sunrise className="size-6" />
                    <span className="text-sm font-medium">Lever de soleil animé</span>
                  </div>
                  <ImageField value="" onChange={(v) => set("background_image", v)} label="image de fond du bandeau" previewClassName="hidden" />
                </div>
              )}
            </Field>
            {f.background_image ? (
              <Field label={`Assombrir la photo : ${Math.round(f.overlay_opacity * 100)} %`} htmlFor="overlay" hint="Plus la photo est claire, plus il faut l’assombrir pour que le titre reste lisible.">
                <input
                  id="overlay"
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.05}
                  value={f.overlay_opacity}
                  onChange={(e) => set("overlay_opacity", Number(e.target.value))}
                  className="w-full accent-stone-900"
                />
              </Field>
            ) : null}
          </div>
        </div>
      </Panel>
    </form>
  );
}
