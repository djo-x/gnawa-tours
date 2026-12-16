"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

// Sections show on the home page, and their titles in the header and footer of every trip page.
function revalidateSite() {
  revalidatePath("/");
  revalidatePath("/voyages/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/sections");
}

function sectionError(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Une autre section utilise déjà cet identifiant. Changez-le dans « Réglages avancés ».";
  return error.message;
}

const sectionSchema = z.object({
  section_key: z.string().min(1),
  title: z.string().min(1),
  nav_title: z.string().min(1),
  subtitle: z.string().optional().default(""),
  content: z.record(z.string(), z.unknown()).default({}),
  layout_type: z.enum(["text-left", "text-right", "centered", "full-bleed", "grid", "faq", "map"]),
  background_image: z.string().optional().default(""),
  is_visible: z.boolean().default(true),
  display_order: z.coerce.number().default(0),
});

export async function createSection(data: z.infer<typeof sectionSchema>) {
  const parsed = sectionSchema.parse(data);

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: "Supabase n’est pas configuré" };
  }

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();

  if (!parsed.display_order) {
    const { data: last } = await supabase.from("dynamic_sections").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle();
    parsed.display_order = (Number(last?.display_order) || 0) + 1;
  }
  const { data: inserted, error } = await supabase.from("dynamic_sections").insert(parsed).select("id").single();
  if (error) return { error: sectionError(error) };

  revalidateSite();
  return { success: true, id: inserted?.id as string };
}

export async function updateSection(id: string, data: z.infer<typeof sectionSchema>) {
  const parsed = sectionSchema.parse(data);

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: "Supabase n’est pas configuré" };
  }

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();

  const { error } = await supabase.from("dynamic_sections").update(parsed).eq("id", id);
  if (error) return { error: sectionError(error) };

  revalidateSite();
  return { success: true };
}

export async function deleteSection(id: string) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: "Supabase n’est pas configuré" };
  }

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();

  const { error } = await supabase.from("dynamic_sections").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidateSite();
  return { success: true };
}

export async function toggleSectionVisibility(id: string, is_visible: boolean) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: "Supabase n’est pas configuré" };
  }

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();

  const { error } = await supabase.from("dynamic_sections").update({ is_visible }).eq("id", id);
  if (error) return { error: error.message };

  revalidateSite();
  return { success: true };
}

/** Move a section one place up or down on the home page. */
export async function moveSection(id: string, direction: "up" | "down") {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: "Supabase n’est pas configuré" };
  }
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase.from("dynamic_sections").select("id, display_order").order("display_order").order("created_at");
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
        : supabase.from("dynamic_sections").update({ display_order: i + 1 }).eq("id", rowId)
    )
  );
  const failed = results.find((r) => r?.error);
  if (failed?.error) return { error: failed.error.message };

  revalidateSite();
  return { success: true };
}
