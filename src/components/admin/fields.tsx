"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, ImagePlus, Images, Link2, Loader2, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog";
import { useMediaLibrary } from "@/hooks/use-media-library";
import { cn } from "@/lib/utils";

export { Hint } from "@/components/admin/kit";

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Split pasted text into clean lines (bullets and numbering removed). */
export function pastedLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-•*·–]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

export async function uploadImage(file: File): Promise<string | null> {
  const body = new FormData();
  body.append("file", file);
  try {
    const res = await fetch("/api/upload", { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) {
      toast.error(json.error || "La photo n’a pas pu être envoyée.");
      return null;
    }
    return json.url as string;
  } catch {
    toast.error("La photo n’a pas pu être envoyée. Vérifiez la connexion.");
    return null;
  }
}

export function MoveButtons({
  index,
  count,
  onMove,
  label,
}: {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  label: string;
}) {
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
        aria-label={`Monter ${label}`}
        title="Monter"
      >
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
        aria-label={`Descendre ${label}`}
        title="Descendre"
      >
        <ArrowDown />
      </Button>
    </>
  );
}

export function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      aria-label={label}
      title="Supprimer"
      className="text-muted-foreground hover:bg-red-50 hover:text-red-700"
    >
      <X />
    </Button>
  );
}

/** One photo: preview, then choose from the library, upload from the computer, or paste a link. */
export function ImageField({
  value,
  onChange,
  label,
  emptyText = "Aucune photo",
  previewClassName = "aspect-[16/9] w-full",
  fit = "cover",
}: {
  value: string;
  onChange: (url: string) => void;
  label: string;
  emptyText?: string;
  previewClassName?: string;
  fit?: "cover" | "contain";
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { media, loading, refresh } = useMediaLibrary();

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const url = await uploadImage(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (url) {
      onChange(url);
      toast.success("Photo ajoutée");
    }
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "group relative overflow-hidden rounded-lg border bg-secondary/50",
          previewClassName,
          !value && "border-dashed"
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void upload(e.dataTransfer.files?.[0]);
        }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={`Aperçu : ${label}`}
            className={cn("h-full w-full", fit === "contain" ? "object-contain p-3" : "object-cover")}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-3 text-center text-sm text-muted-foreground">
            <ImagePlus className="size-5" />
            <span>{emptyText}</span>
            <span className="text-xs">Glissez une photo ici</span>
          </div>
        )}
        {uploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            setPickerOpen(true);
            await refresh();
          }}
        >
          <Images /> Médiathèque
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void upload(e.target.files?.[0])}
        />
        <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
          <Upload /> Importer
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setLinkOpen((o) => !o)} aria-expanded={linkOpen}>
          <Link2 /> Lien
        </Button>
        {value ? (
          <Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-red-700" onClick={() => onChange("")}>
            Retirer
          </Button>
        ) : null}
      </div>
      {linkOpen ? (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="https://…"
          aria-label={`Lien de la photo : ${label}`}
          autoFocus
        />
      ) : null}
      <MediaLibraryDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        media={media}
        loading={loading}
        onRefresh={refresh}
        onPick={(url) => onChange(url)}
        title={`Choisir : ${label}`}
      />
    </div>
  );
}

/** A list of short texts: add, remove, reorder, and paste several lines at once. */
export function StringList({
  items,
  onChange,
  addLabel,
  itemLabel,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  itemLabel: string;
  placeholder?: string;
}) {
  const [paste, setPaste] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const add = () => {
    onChange([...items, ""]);
    // Focus the new line so typing can start straight away.
    requestAnimationFrame(() => {
      const inputs = listRef.current?.querySelectorAll("input");
      inputs?.[inputs.length - 1]?.focus();
    });
  };

  return (
    <div className="space-y-2">
      {items.length ? (
        <div ref={listRef} className="space-y-1.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}</span>
              <Input
                value={item}
                placeholder={placeholder}
                aria-label={`${itemLabel} ${i + 1}`}
                onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (i === items.length - 1) add();
                  }
                }}
              />
              <MoveButtons index={i} count={items.length} label={`${itemLabel} ${i + 1}`} onMove={(a, b) => onChange(move(items, a, b))} />
              <RemoveButton onClick={() => onChange(items.filter((_, j) => j !== i))} label={`Supprimer ${itemLabel} ${i + 1}`} />
            </div>
          ))}
        </div>
      ) : (
        <div ref={listRef} />
      )}
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus /> {addLabel}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setPaste(paste === null ? "" : null)} aria-expanded={paste !== null}>
          <ClipboardPaste /> Coller plusieurs lignes
        </Button>
      </div>
      {paste !== null ? (
        <div className="space-y-2 rounded-lg border bg-secondary/40 p-3">
          <Textarea
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"Collez une liste ici, une ligne = un élément.\nLes tirets et numéros sont retirés."}
            aria-label={`Coller plusieurs ${itemLabel}s`}
            autoFocus
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!pastedLines(paste).length}
              onClick={() => {
                onChange([...items.filter((x) => x.trim()), ...pastedLines(paste)]);
                setPaste(null);
              }}
            >
              Ajouter {pastedLines(paste).length || ""} ligne{pastedLines(paste).length > 1 ? "s" : ""}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPaste(null)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Ordered photos: reorder, remove, add from the library or the computer. */
export function ImageList({
  urls,
  onChange,
  label,
  captions,
  onCaptionsChange,
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
  label: string;
  /** With captions, each photo gets a text field and captions move with their photo. */
  captions?: string[];
  onCaptionsChange?: (captions: string[]) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { media, loading, refresh } = useMediaLibrary();
  const withCaptions = Boolean(captions && onCaptionsChange);

  const update = (nextUrls: string[], nextCaptions?: string[]) => {
    onChange(nextUrls);
    if (withCaptions) onCaptionsChange!(nextCaptions ?? captions!);
  };
  const cap = (i: number) => captions?.[i] ?? "";

  async function uploadMany(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      const url = await uploadImage(file);
      if (url) added.push(url);
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (added.length) {
      update([...urls, ...added], withCaptions ? [...urls.map((_, i) => cap(i)), ...added.map(() => "")] : undefined);
      toast.success(added.length > 1 ? `${added.length} photos ajoutées` : "Photo ajoutée");
    }
  }

  return (
    <div className="space-y-3">
      {urls.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-secondary/40 px-4 py-8 text-center text-sm text-muted-foreground"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void uploadMany(e.dataTransfer.files);
          }}
        >
          <Images className="size-5" />
          Aucune photo. Glissez des photos ici ou utilisez les boutons.
        </div>
      ) : (
        <ol className={cn("grid gap-3", withCaptions ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}>
          {urls.map((url, i) => (
            <li key={`${url}-${i}`} className="overflow-hidden rounded-lg border bg-card">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={cap(i) || `${label} ${i + 1}`} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-xs font-medium text-white tabular-nums">{i + 1}</span>
              </div>
              {withCaptions ? (
                <div className="px-2 pt-2">
                  <Input
                    value={cap(i)}
                    onChange={(e) => onCaptionsChange!(urls.map((_, j) => (j === i ? e.target.value : cap(j))))}
                    placeholder="Légende"
                    aria-label={`Légende de la photo ${i + 1}`}
                    className="h-8 text-sm"
                  />
                </div>
              ) : null}
              <div className="flex items-center justify-end px-1 py-1">
                <MoveButtons
                  index={i}
                  count={urls.length}
                  label={`la photo ${i + 1}`}
                  onMove={(a, b) => update(move(urls, a, b), withCaptions ? move(urls.map((_, j) => cap(j)), a, b) : undefined)}
                />
                <RemoveButton
                  label={`Retirer la photo ${i + 1}`}
                  onClick={() =>
                    update(
                      urls.filter((_, j) => j !== i),
                      withCaptions ? urls.map((_, j) => cap(j)).filter((_, j) => j !== i) : undefined
                    )
                  }
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            setSelected([]);
            setPickerOpen(true);
            await refresh();
          }}
        >
          <Images /> Ajouter depuis la médiathèque
        </Button>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void uploadMany(e.target.files)} />
        <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="animate-spin" /> : <Upload />} Importer
        </Button>
      </div>
      <MediaLibraryDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        media={media}
        loading={loading}
        onRefresh={refresh}
        multiple
        selectedUrls={selected}
        onToggleSelect={(url) => setSelected((p) => (p.includes(url) ? p.filter((u) => u !== url) : [...p, url]))}
        onConfirm={() => {
          const fresh = selected.filter((u) => !urls.includes(u));
          update([...urls, ...fresh], withCaptions ? [...urls.map((_, i) => cap(i)), ...fresh.map(() => "")] : undefined);
          setPickerOpen(false);
        }}
        title={`Ajouter des photos : ${label}`}
      />
    </div>
  );
}
