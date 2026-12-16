import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionEditor } from "@/components/admin/section-form";
import { normalizeSection } from "@/lib/content";

export const metadata: Metadata = { title: "Modifier une section" };
export const dynamic = "force-dynamic";

export default async function EditSectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data } = await supabase.from("dynamic_sections").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const section = normalizeSection(data);
  return <SectionEditor key={`${section.id}-${section.updated_at}`} section={section} />;
}
