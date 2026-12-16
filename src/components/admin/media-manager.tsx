"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Images, Loader2, Music2, Search, SearchX, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Field, PageHeader, useConfirm } from "@/components/admin/kit";
import { createClient } from "@/lib/supabase/client";
import { fullDate } from "@/lib/admin";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/settings";

type Kind = "all" | "image" | "audio";
const isAudio = (m: MediaItem) => (m.file_type ?? "").startsWith("audio/");
const isImage = (m: MediaItem) => (m.file_type ?? "").startsWith("image/") || /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(m.file_url);

function size(bytes: number | null) {
  if (!bytes) return null;
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo` : `${Math.round(bytes / 1024)} Ko`;
}

/** Upload files one by one through /api/upload, which also records them in the media table. */
export async function uploadFiles(files: File[], onProgress?: (done: number) => void): Promise<number> {
  let ok = 0;
  for (const [i, file] of files.entries()) {
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (res.ok) ok += 1;
      else {
        const err = await res.json().catch(() => ({}));
        toast.error(`${file.name} : ${err.error || "envoi impossible"}`);
      }
    } catch {
      toast.error(`${file.name} : envoi impossible`);
    }
    onProgress?.(i + 1);
  }
  return ok;
}

export function MediaManager({ initial }: { initial: MediaItem[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("all");
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { confirm, dialog } = useConfirm();
  const media = initial;

  const counts = useMemo(
    () => ({ all: media.length, image: media.filter(isImage).length, audio: media.filter(isAudio).length }),
    [media]
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return media.filter((m) => {
      if (kind === "image" && !isImage(m)) return false;
      if (kind === "audio" && !isAudio(m)) return false;
      return !q || m.file_name.toLowerCase().includes(q) || (m.alt_text ?? "").toLowerCase().includes(q);
    });
  }, [media, kind, query]);

  async function upload(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") || f.type.startsWith("audio/"));
    if (!files.length) return;
    setProgress({ done: 0, total: files.length });
    const ok = await uploadFiles(files, (done) => setProgress({ done, total: files.length }));
    setProgress(null);
    if (fileRef.current) fileRef.current.value = "";
    if (ok) toast.success(ok > 1 ? `${ok} fichiers ajoutés` : "Fichier ajouté");
    router.refresh();
  }

  function show(m: MediaItem) {
    setOpen(m);
    setAlt(m.alt_text ?? "");
    setCopied(false);
  }

  async function saveAlt() {
    if (!open) return;
    const { error } = await createClient().from("media").update({ alt_text: alt.trim() || null }).eq("id", open.id);
    if (error) {
      toast.error("Description non enregistrée.", { description: error.message });
      return;
    }
    toast.success("Description enregistrée");
    setOpen(null);
    router.refresh();
  }

  async function remove(item: MediaItem) {
    // Photos under /images/ ship with the site itself: only the library entry is removed.
    const sitePhoto = item.file_url.startsWith("/images/");
    const ok = await confirm({
      title: sitePhoto ? "Retirer de la médiathèque ?" : "Supprimer ce fichier ?",
      description: sitePhoto
        ? "Cette photo fait partie du site : elle reste en place là où elle est utilisée, elle n’apparaîtra simplement plus dans la médiathèque."
        : "Le fichier sera effacé. S’il est utilisé sur une page, il n’y apparaîtra plus.",
      confirmLabel: sitePhoto ? "Retirer" : "Supprimer",
      danger: true,
    });
    if (!ok) return;
    const supabase = createClient();
    if (!sitePhoto && item.file_url.includes("/gnawa-media/")) {
      const path = item.file_url.split("/gnawa-media/").pop()?.split("?")[0];
      if (path) {
        const { error } = await supabase.storage.from("gnawa-media").remove([path]);
        if (error) {
          toast.error("Fichier non supprimé du stockage.", { description: error.message });
          return;
        }
      }
    }
    const { error } = await supabase.from("media").delete().eq("id", item.id);
    if (error) {
      toast.error("Suppression impossible.", { description: error.message });
      return;
    }
    toast.success(sitePhoto ? "Retirée de la médiathèque" : "Fichier supprimé");
    setOpen(null);
    router.refresh();
  }

  const absolute = (url: string) => (url.startsWith("/") ? `${window.location.origin}${url}` : url);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void upload(e.dataTransfer.files);
      }}
      className="relative"
    >
      <PageHeader
        title="Photos et fichiers"
        description="Toutes les photos et musiques du site. Glissez des fichiers n’importe où sur cette page pour les ajouter."
        actions={
          <>
            <input ref={fileRef} type="file" accept="image/*,audio/*" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
            <Button onClick={() => fileRef.current?.click()} disabled={Boolean(progress)}>
              {progress ? <Loader2 className="animate-spin" /> : <Upload />}
              {progress ? `Envoi ${progress.done}/${progress.total}…` : "Ajouter des fichiers"}
            </Button>
          </>
        }
      />

      {dragging ? (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-stone-900/30 backdrop-blur-[1px] lg:pl-60">
          <div className="rounded-xl border-2 border-dashed border-white bg-stone-900/70 px-10 py-8 text-center text-white">
            <Upload className="mx-auto mb-2 size-6" />
            Déposez pour ajouter
          </div>
        </div>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1" role="tablist" aria-label="Type de fichier">
          {(
            [
              ["all", "Tout"],
              ["image", "Photos"],
              ["audio", "Musique"],
            ] as [Kind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                kind === k ? "bg-stone-900 text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {label}
              <span className={cn("rounded px-1 text-xs tabular-nums", kind === k ? "bg-white/15" : "bg-secondary")}>{counts[k]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un fichier…" aria-label="Rechercher un fichier" className="pl-8" />
        </div>
      </div>

      {media.length === 0 ? (
        <EmptyState
          icon={Images}
          title="La médiathèque est vide"
          action={
            <Button onClick={() => fileRef.current?.click()}>
              <Upload /> Ajouter des fichiers
            </Button>
          }
        >
          Ajoutez vos photos ici pour les utiliser ensuite dans les voyages et sur la page d’accueil.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={SearchX} title="Aucun fichier ne correspond" />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => show(m)}
                className="group block w-full overflow-hidden rounded-lg border bg-card text-left transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative block aspect-square bg-secondary">
                  {isAudio(m) ? (
                    <Music2 className="absolute inset-0 m-auto size-7 text-muted-foreground" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.file_url} alt={m.alt_text || m.file_name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  )}
                </span>
                <span className="block truncate px-2.5 py-2 text-xs text-muted-foreground" title={m.file_name}>
                  {m.file_name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open ? (
          <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="truncate pr-6">{open.file_name}</DialogTitle>
              <DialogDescription>
                {[size(open.file_size), open.created_at ? `ajouté le ${fullDate(open.created_at)}` : null].filter(Boolean).join(" · ")}
              </DialogDescription>
            </DialogHeader>
            {isAudio(open) ? (
              <audio controls preload="none" src={open.file_url} className="w-full" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.file_url} alt={open.alt_text || open.file_name} className="max-h-[50vh] w-full rounded-lg bg-secondary object-contain" />
            )}
            {!isAudio(open) ? (
              <Field label="Description de la photo" htmlFor="alt" hint="Lue par Google et par les personnes malvoyantes. Par exemple : Caravane de dromadaires au coucher du soleil.">
                <Input id="alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Décrivez ce que montre la photo" />
              </Field>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  className="text-red-700 hover:bg-red-50 hover:text-red-800"
                  onClick={() => void remove(open)}
                >
                  <Trash2 /> {open.file_url.startsWith("/images/") ? "Retirer" : "Supprimer"}
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(absolute(open.file_url));
                    setCopied(true);
                  }}
                >
                  {copied ? <Check /> : <Copy />} {copied ? "Lien copié" : "Copier le lien"}
                </Button>
              </div>
              {!isAudio(open) ? (
                <Button onClick={() => void saveAlt()} disabled={alt === (open.alt_text ?? "")}>
                  Enregistrer
                </Button>
              ) : null}
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
      {dialog}
    </div>
  );
}
