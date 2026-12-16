import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/kit";
import { HeroEditor } from "@/components/admin/hero-editor";
import { SectionsList, type SectionListItem } from "@/components/admin/sections-list";
import { isRendered } from "@/components/site/parts";
import { normalizeHero, normalizeSection } from "@/lib/content";
import type { HeroSettings } from "@/types/section";

export const metadata: Metadata = { title: "Page d’accueil" };
export const dynamic = "force-dynamic";

export default async function HomePageEditor() {
  let hero: HeroSettings | null = null;
  let sections: SectionListItem[] = [];
  let tripCount = 0;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const [heroRes, sectionsRes, tripsRes] = await Promise.all([
      supabase.from("hero_settings").select("*").limit(1).maybeSingle(),
      supabase.from("dynamic_sections").select("*").order("display_order").order("created_at"),
      supabase.from("programs").select("id", { count: "exact", head: true }).eq("is_published", true),
    ]);
    hero = normalizeHero(heroRes.data);
    sections = (sectionsRes.data ?? []).map((row) => {
      const s = normalizeSection(row);
      return { ...s, empty: !isRendered(s) };
    });
    tripCount = tripsRes.count ?? 0;
  }

  return (
    <>
      <PageHeader
        title="Page d’accueil"
        description="Les blocs de la page, dans l’ordre où le visiteur les voit en descendant."
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Voir la page
              </a>
            </Button>
            <Button asChild>
              <Link href="/admin/sections/new">
                <Plus /> Ajouter une section
              </Link>
            </Button>
          </>
        }
      />
      <div className="space-y-6">
        {hero ? <HeroEditor hero={hero} /> : null}
        <SectionsList sections={sections} tripCount={tripCount} />
      </div>
    </>
  );
}
