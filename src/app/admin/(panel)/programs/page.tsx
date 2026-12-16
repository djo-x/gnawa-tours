import Link from "next/link";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/kit";
import { ProgramsList, type ProgramListItem } from "@/components/admin/programs-list";

export const metadata: Metadata = { title: "Voyages" };
export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  let programs: ProgramListItem[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("programs")
      .select("id, title, slug, duration, difficulty, cover_image, is_published, price_eur, price_dzd, start_date, end_date, display_order")
      .order("display_order")
      .order("created_at");
    programs = (data ?? []) as ProgramListItem[];
  }

  return (
    <>
      <PageHeader
        title="Voyages"
        description="Chaque voyage a sa page sur le site. L’ordre ici est l’ordre de « Nos voyages » sur l’accueil."
        actions={
          <Button asChild>
            <Link href="/admin/programs/new">
              <Plus /> Nouveau voyage
            </Link>
          </Button>
        }
      />
      <ProgramsList programs={programs} />
    </>
  );
}
