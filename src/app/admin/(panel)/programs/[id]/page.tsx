import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProgramEditor } from "@/components/admin/program-form";
import { normalizeProgram } from "@/lib/content";

export const metadata: Metadata = { title: "Modifier un voyage" };
export const dynamic = "force-dynamic";

export default async function EditProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data } = await supabase.from("programs").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const program = normalizeProgram(data);
  return <ProgramEditor key={`${program.id}-${program.updated_at}`} program={program} />;
}
