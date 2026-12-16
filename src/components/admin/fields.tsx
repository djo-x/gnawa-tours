"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, Image as ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog";
import { useMediaLibrary } from "@/hooks/use-media-library";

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
      toast.error(json.error || "Échec de l’envoi");
      return null;
    }
    return json.url as string;
  } catch {
    toast.error("Échec de l’envoi");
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
        size="icon"
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
        aria-label={`Monter ${label}`}
        title="Monter"
      >
        <ArrowUp size={16} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
        aria-label={`Descendre ${label}`}
        title="Descendre"
      >
        <ArrowDown size={16} />
      </Button>
    </>
  );
}

/** One image: preview, URL, choose from the library, upload, remove. */
export function ImageField({
  value,
  onChange,
  label,
  emptyText = "Aucune photo",
  previewClassName = "h-32 w-full",
}: {
  value: string;
  onChange: (url: string) => void;
  label: string;
  emptyText?: string;
  previewClassName?: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { media, loading, refresh } = useMediaLibrary();

  return (
    <div className="space-y-2">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={`Aperçu : ${label}`} className={`${previewClassName} rounded-xl object-cover`} />
      ) : (
        <div className={`${previewClassName} flex items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 text-sm text-muted-foreground`}>
          <ImageIcon size={16} /> {emptyText}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="URL de la photo"
          aria-label={`URL : ${label}`}
          className="min-w-[12rem] flex-1"
        />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await refresh();
            setPickerOpen(true);
          }}
        >
          Choisir
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setUploading(true);
            const url = await uploadImage(file);
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
            if (url) onChange(url);
          }}
        />
        <Button type="button" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
          <Upload size={16} className="mr-1" />
          {uploading ? "Envoi..." : "Envoyer"}
        </Button>
        {value ? (
          <Button type="button" variant="ghost" onClick={() => onChange("")}>
            Retirer
          </Button>
        ) : null}
      </div>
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
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-1">
          <Input
            value={item}
            placeholder={placeholder}
            aria-label={`${itemLabel} ${i + 1}`}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <MoveButtons index={i} count={items.length} label={`${itemLabel} ${i + 1}`} onMove={(a, b) => onChange(move(items, a, b))} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Supprimer ${itemLabel} ${i + 1}`}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => onChange([...items, ""])}>
          <Plus size={16} className="mr-1" /> {addLabel}
        </Button>
        <Button type="button" variant="outline" onClick={() => setPaste(paste === null ? "" : null)}>
          <ClipboardPaste size={16} className="mr-1" /> Coller plusieurs lignes
        </Button>
      </div>
      {paste !== null ? (
        <div className="space-y-2 rounded-xl border border-border/70 p-3">
          <Textarea
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder="Une ligne = un élément"
            aria-label={`Coller plusieurs ${itemLabel}s`}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={() => {
                onChange([...items.filter((x) => x.trim()), ...pastedLines(paste)]);
                setPaste(null);
              }}
            >
              Ajouter ces lignes
            </Button>
            <Button type="button" variant="ghost" onClick={() => setPaste(null)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Ordered photos: reorder, remove, add from the library or by URL. */
export function ImageList({
  urls,
  onChange,
  label,
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
  label: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const { media, loading, refresh } = useMediaLibrary();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Collez l’URL de la photo"
          aria-label={`URL d’une photo : ${label}`}
          className="min-w-[12rem] flex-1"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!input.trim()) return;
            onChange([...urls, input.trim()]);
            setInput("");
          }}
        >
          Ajouter l’URL
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await refresh();
            setSelected([]);
            setPickerOpen(true);
          }}
        >
          Ajouter depuis la bibliothèque
        </Button>
      </div>
      {urls.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 p-6 text-sm text-muted-foreground">
          <ImageIcon size={18} /> Aucune photo pour le moment.
        </div>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {urls.map((url, i) => (
            <li key={`${url}-${i}`} className="overflow-hidden rounded-xl border border-border/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${label} ${i + 1}`} className="aspect-square w-full object-cover" />
              <div className="flex items-center justify-between px-1">
                <span className="px-1 text-xs text-muted-foreground">{i + 1}</span>
                <div className="flex">
                  <MoveButtons index={i} count={urls.length} label={`la photo ${i + 1}`} onMove={(a, b) => onChange(move(urls, a, b))} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Retirer la photo ${i + 1}`}
                    onClick={() => onChange(urls.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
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
          onChange([...urls, ...selected.filter((u) => !urls.includes(u))]);
          setPickerOpen(false);
        }}
        title={`Ajouter des photos : ${label}`}
      />
    </div>
  );
}

export function Part({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <fieldset className="space-y-4 rounded-2xl border border-border/70 p-4 sm:p-5">
      <legend className="px-2 font-heading text-xl">{title}</legend>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      {children}
    </fieldset>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}
