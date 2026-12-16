"use client";

import Link from "next/link";
import { isValidElement, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { STATUS } from "@/lib/admin";
import type { BookingStatus } from "@/types/booking";

/* ------------------------------------------------------------------ page */

export function PageHeader({
  title,
  description,
  back,
  actions,
  badge,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  back?: { href: string; label: string; onClick?: (e: React.MouseEvent) => void };
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <header className="mb-6 space-y-3 sm:mb-8">
      {back ? (
        <Link
          href={back.href}
          onClick={back.onClick}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-[1.7rem]">{title}</h1>
            {badge}
          </div>
          {description ? <p className="max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

/** A white block with a title, used to group related fields. */
export function Panel({
  id,
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  id?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-24 rounded-xl border bg-card shadow-[0_1px_2px_rgba(28,25,23,0.04)]", className)}>
      {title ? (
        <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h2 className="text-[0.95rem] font-semibold text-foreground">{title}</h2>
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn("space-y-5 p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Label, control and an optional help line. */
export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
  className,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 text-sm font-medium text-foreground">
        {label}
        {optional ? <span className="text-xs font-normal text-muted-foreground">Facultatif</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Hint({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-xs leading-relaxed text-muted-foreground", className)}>{children}</p>;
}

/* ---------------------------------------------------------------- switch */

export function Switch({
  checked,
  onChange,
  label,
  description,
  id,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: React.ReactNode;
  description?: React.ReactNode;
  id: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm font-medium">
          {label}
        </label>
        {description ? <p className="text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      <Toggle id={id} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

/** The bare switch, for tables and headers. */
export function Toggle({
  checked,
  onChange,
  id,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-emerald-600" : "bg-stone-300"
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

/* ---------------------------------------------------------------- badges */

export function Pill({ tone = "neutral", children }: { tone?: "neutral" | "green" | "amber" | "blue" | "brand"; children: React.ReactNode }) {
  const tones = {
    neutral: "bg-stone-100 text-stone-600 ring-stone-500/15",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
    blue: "bg-blue-50 text-blue-700 ring-blue-600/15",
    brand: "bg-brand-soft text-brand ring-brand/20",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone])}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const s = STATUS[status] ?? STATUS.new;
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", s.pill)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

export function LiveBadge({ live, on = "En ligne", off = "Brouillon" }: { live: boolean; on?: string; off?: string }) {
  return (
    <Pill tone={live ? "green" : "neutral"}>
      <span className={cn("size-1.5 rounded-full", live ? "bg-emerald-500" : "bg-stone-400")} />
      {live ? on : off}
    </Pill>
  );
}

/* ----------------------------------------------------------------- empty */

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  /** A component (from client files) or an icon already drawn, like <Inbox /> (from server pages). */
  icon: LucideIcon | React.ReactElement;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const Icon = isValidElement(icon) ? null : (icon as LucideIcon);
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center", className)}>
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        {Icon ? <Icon className="size-5" /> : (icon as React.ReactElement)}
      </div>
      <p className="font-medium">{title}</p>
      {children ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------- save bar */

/**
 * Sticky bar at the bottom of an editing page. It stays visible so the
 * save button is never more than a glance away, and says when something changed.
 */
export function SaveBar({
  form,
  dirty,
  saving,
  onDiscard,
  saveLabel = "Enregistrer",
  isNew,
}: {
  form: string;
  dirty: boolean;
  saving: boolean;
  onDiscard?: () => void;
  saveLabel?: string;
  isNew?: boolean;
}) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-8 border-t bg-card/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {dirty ? (
            <>
              <span className="size-2 rounded-full bg-amber-500" />
              Modifications non enregistrées
            </>
          ) : isNew ? (
            "Nouveau, pas encore enregistré"
          ) : (
            "Tout est enregistré"
          )}
        </p>
        <div className="flex gap-2">
          {dirty && onDiscard ? (
            <Button type="button" variant="ghost" onClick={onDiscard} disabled={saving}>
              Annuler les modifications
            </Button>
          ) : null}
          <Button type="submit" form={form} disabled={saving || (!dirty && !isNew)}>
            {saving ? <Loader2 className="animate-spin" /> : null}
            {saving ? "Enregistrement…" : saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Ask before leaving the tab with unsaved changes. */
export function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

/* --------------------------------------------------------------- confirm */

type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

/**
 * In-page confirmation instead of window.confirm.
 * const { confirm, dialog } = useConfirm(); ... if (await confirm({...})) ...; render {dialog}.
 */
export function useConfirm() {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpts(null);
  };

  const dialog = (
    <Dialog open={opts !== null} onOpenChange={(open) => (!open ? close(false) : undefined)}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{opts?.title}</DialogTitle>
          {opts?.description ? <DialogDescription>{opts.description}</DialogDescription> : null}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            {opts?.cancelLabel ?? "Annuler"}
          </Button>
          <Button variant={opts?.danger ? "destructive" : "default"} onClick={() => close(true)} autoFocus>
            {opts?.confirmLabel ?? "Confirmer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { confirm, dialog };
}
