"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Music2, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/settings";

interface MediaLibraryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  media: MediaItem[];
  loading?: boolean;
  onRefresh: () => Promise<void>;
  multiple?: boolean;
  selectedUrls?: string[];
  onToggleSelect?: (url: string) => void;
  onPick?: (url: string) => void;
  onConfirm?: () => void;
  title?: string;
  fileKind?: "image" | "audio" | "all";
}

/** Pick one or several files from the library, or upload new ones right here. */
export function MediaLibraryDialog({
  open,
  onOpenChange,
  media,
  loading = false,
  onRefresh,
  multiple = false,
  selectedUrls = [],
  onToggleSelect,
  onPick,
  onConfirm,
  title = "Médiathèque",
  fileKind = "image",
}: MediaLibraryDialogProps) {
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const accept = fileKind === "audio" ? "audio/*" : fileKind === "all" ? "image/*,audio/*" : "image/*";

  const filtered = media.filter((item) => {
    const type = item.file_type || "";
    const audio = type.startsWith("audio/");
    if (fileKind === "image" && audio) return false;
    if (fileKind === "audio" && !audio) return false;
    const q = search.trim().toLowerCase();
    return !q || item.file_name.toLowerCase().includes(q) || (item.alt_text || "").toLowerCase().includes(q);
  });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    let ok = 0;
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.append("file", file);
      try {
        const res = await fetch("/api/upload", { method: "POST", body });
        if (res.ok) ok += 1;
        else toast.error(`${file.name} : ${(await res.json().catch(() => ({}))).error || "envoi impossible"}`);
      } catch {
        toast.error(`${file.name} : envoi impossible`);
      }
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (ok) toast.success(ok > 1 ? `${ok} fichiers ajoutés, choisissez-les ci-dessous` : "Fichier ajouté, choisissez-le ci-dessous");
    await onRefresh();
  }

  function select(url: string) {
    if (multiple) {
      onToggleSelect?.(url);
      return;
    }
    onPick?.(url);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 p-0 sm:max-w-4xl">
        <DialogHeader className="border-b p-5 pb-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{multiple ? "Cliquez sur les photos à ajouter, puis validez." : "Cliquez sur un fichier pour le choisir."}</DialogDescription>
          <div className="flex gap-2 pt-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" aria-label="Rechercher un fichier" />
            </div>
            <input ref={fileRef} type="file" accept={accept} multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="animate-spin" /> : <Upload />} Importer
            </Button>
          </div>
        </DialogHeader>

        <div
          className="min-h-[16rem] flex-1 overflow-y-auto p-5"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void upload(e.dataTransfer.files);
          }}
        >
          {loading && media.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" /> Chargement…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-1 text-center text-sm text-muted-foreground">
              Aucun fichier. Importez-en un, ou glissez-le ici.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filtered.map((item) => {
                const selected = selectedUrls.includes(item.file_url);
                const audio = (item.file_type || "").startsWith("audio/");
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => select(item.file_url)}
                    aria-pressed={multiple ? selected : undefined}
                    className={cn(
                      "group relative overflow-hidden rounded-lg border bg-card text-left transition",
                      selected ? "border-stone-900 ring-2 ring-stone-900" : "hover:border-stone-400"
                    )}
                  >
                    <span className="relative block aspect-square bg-secondary">
                      {audio ? (
                        <Music2 className="absolute inset-0 m-auto size-6 text-muted-foreground" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.file_url} alt={item.alt_text || item.file_name} loading="lazy" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="block truncate px-2 py-1.5 text-xs text-muted-foreground">{item.file_name}</span>
                    {selected ? (
                      <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-stone-900 text-white">
                        <Check className="size-3.5" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple ? (
          <div className="flex items-center justify-between border-t p-4">
            <p className="text-sm text-muted-foreground">
              {selectedUrls.length ? `${selectedUrls.length} sélectionné${selectedUrls.length > 1 ? "s" : ""}` : "Rien de sélectionné"}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Annuler
              </Button>
              <Button onClick={onConfirm} disabled={selectedUrls.length === 0}>
                Ajouter
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
