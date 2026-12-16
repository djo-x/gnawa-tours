import type { Metadata } from "next";
import { SettingsEditor, type SettingsForm } from "@/components/admin/settings-editor";

export const metadata: Metadata = { title: "Paramètres" };
export const dynamic = "force-dynamic";

function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    const url = v.url ?? v.src ?? v.value;
    if (typeof url === "string") return url;
  }
  return "";
}

function strings(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === "string" && x.trim() !== "");
  if (typeof value === "string" && value.trim()) {
    try {
      return strings(JSON.parse(value));
    } catch {
      return value.split(",").map((x) => x.trim()).filter(Boolean);
    }
  }
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    return strings(v.tracks ?? v.urls ?? v.items ?? []);
  }
  return [];
}

function bool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  return typeof value === "string" && ["true", "1", "yes", "on"].includes(value.trim().toLowerCase());
}

export default async function SettingsPage() {
  const map: Record<string, unknown> = {};
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase.from("site_settings").select("key, value");
    for (const row of data ?? []) map[row.key as string] = row.value;
  }

  const initial: SettingsForm = {
    site_name: text(map.site_name) || "Gnaoua Tours",
    site_logo: text(map.site_logo),
    whatsapp_number: text(map.whatsapp_number),
    contact_phone: text(map.contact_phone),
    contact_email: text(map.contact_email),
    address: text(map.address),
    instagram_url: text(map.instagram_url),
    departure_city: text(map.departure_city) || "Alger",
    ambient_music_enabled: bool(map.ambient_music_enabled),
    ambient_music_tracks: strings(map.ambient_music_tracks),
  };

  return <SettingsEditor initial={initial} />;
}
