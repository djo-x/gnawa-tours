"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { normalizeProgramInput, programSchema, type ProgramInput } from "@/lib/program-schema";

type Result = { success?: true; error?: string; id?: string };

function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue?.message || "Formulaire invalide.";
}

function dbError(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Cet identifiant (slug) est déjà utilisé par un autre programme. Choisissez-en un autre.";
  return error.message;
}

function revalidateProgram(...slugs: (string | null | undefined)[]) {
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  for (const slug of new Set(slugs.filter(Boolean))) revalidatePath(`/voyages/${slug}`);
  // Other trip pages list this one in "Ou bien partir vers", the footer and the form.
  revalidatePath("/voyages/[slug]", "page");
  revalidatePath("/admin/programs");
  revalidatePath("/admin/dashboard");
}

async function client() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { createClient } = await import("@/lib/supabase/server");
  return createClient();
}

export async function createProgram(data: ProgramInput): Promise<Result> {
  const parsed = programSchema.safeParse(data);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };

  const row = normalizeProgramInput(parsed.data);
  // New trips go last unless an order was chosen.
  if (!row.display_order) {
    const { data: last } = await supabase.from("programs").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle();
    row.display_order = (Number(last?.display_order) || 0) + 1;
  }
  const { data: inserted, error } = await supabase.from("programs").insert(row).select("id").single();
  if (error) return { error: dbError(error) };

  revalidateProgram(row.slug);
  return { success: true, id: inserted?.id as string };
}

export async function updateProgram(id: string, data: ProgramInput): Promise<Result> {
  const parsed = programSchema.safeParse(data);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };

  const { data: before } = await supabase.from("programs").select("slug").eq("id", id).maybeSingle();
  const row = normalizeProgramInput(parsed.data);
  const { error } = await supabase.from("programs").update(row).eq("id", id);
  if (error) return { error: dbError(error) };

  revalidateProgram(row.slug, before?.slug as string | undefined);
  return { success: true };
}

export async function deleteProgram(id: string): Promise<Result> {
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };

  const { data: before } = await supabase.from("programs").select("slug").eq("id", id).maybeSingle();
  const { error } = await supabase.from("programs").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidateProgram(before?.slug as string | undefined);
  return { success: true };
}

export async function toggleProgramPublished(id: string, is_published: boolean): Promise<Result> {
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };

  const { data: row, error } = await supabase
    .from("programs")
    .update({ is_published })
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error) return { error: error.message };

  revalidateProgram(row?.slug as string | undefined);
  return { success: true };
}

/** Unpublished copy with a free slug: the bag list, inclusions and questions are mostly shared. */
export async function duplicateProgram(id: string): Promise<Result> {
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };

  const { data: src, error: readError } = await supabase.from("programs").select("*").eq("id", id).maybeSingle();
  if (readError || !src) return { error: readError?.message || "Programme introuvable." };

  const base = `${String(src.slug).replace(/-copie(-\d+)?$/, "")}-copie`;
  const { data: taken } = await supabase.from("programs").select("slug").like("slug", `${base}%`);
  const used = new Set((taken ?? []).map((r) => r.slug as string));
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;

  const copy = { ...src } as Record<string, unknown>;
  delete copy.id;
  delete copy.created_at;
  delete copy.updated_at;
  copy.slug = slug;
  copy.title = `${src.title} (copie)`;
  copy.is_published = false;
  copy.display_order = (Number(src.display_order) || 0) + 1;

  const { data: inserted, error } = await supabase.from("programs").insert(copy).select("id").single();
  if (error) return { error: dbError(error) };

  revalidatePath("/admin/programs");
  return { success: true, id: inserted?.id as string };
}

/** Move a trip one place up or down in the list shown on the site. */
export async function moveProgram(id: string, direction: "up" | "down"): Promise<Result> {
  const supabase = await client();
  if (!supabase) return { error: "Supabase n’est pas configuré" };
  const { data, error } = await supabase.from("programs").select("id, display_order").order("display_order").order("created_at");
  if (error || !data) return { error: error?.message || "Liste introuvable." };

  const ids = data.map((r) => r.id as string);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return { success: true };
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const results = await Promise.all(
    ids.map((rowId, i) =>
      Number(data.find((r) => r.id === rowId)?.display_order) === i + 1
        ? null
        : supabase.from("programs").update({ display_order: i + 1 }).eq("id", rowId)
    )
  );
  const failed = results.find((r) => r?.error);
  if (failed?.error) return { error: failed.error.message };

  revalidateProgram();
  return { success: true };
}
