import type { Metadata } from "next";
import { MediaManager } from "@/components/admin/media-manager";
import type { MediaItem } from "@/types/settings";

export const metadata: Metadata = { title: "Photos et fichiers" };
export const dynamic = "force-dynamic";

export default async function MediaPage() {
  let media: MediaItem[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase.from("media").select("*").order("created_at", { ascending: false });
    media = (data ?? []) as MediaItem[];
  }
  return <MediaManager initial={media} />;
}
