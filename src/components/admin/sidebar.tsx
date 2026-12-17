"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  ExternalLink,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  PanelsTopLeft,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; hint: string };

const NAV: NavItem[] = [
  { href: "/admin/dashboard", label: "Tableau de bord", icon: LayoutDashboard, hint: "Vue d’ensemble" },
  { href: "/admin/bookings", label: "Réservations", icon: Inbox, hint: "Demandes reçues" },
  { href: "/admin/analytics", label: "Statistiques", icon: BarChart3, hint: "Visiteurs et clics" },
  { href: "/admin/programs", label: "Voyages", icon: Map, hint: "Pages des voyages" },
  { href: "/admin/sections", label: "Page d’accueil", icon: PanelsTopLeft, hint: "Bandeau et sections" },
  { href: "/admin/media", label: "Photos et fichiers", icon: Images, hint: "Médiathèque" },
  { href: "/admin/settings", label: "Paramètres", icon: Settings, hint: "Contact, logo, musique" },
];

function Brand() {
  return (
    <Link href="/admin/dashboard" className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-stone-900 text-[0.8rem] font-semibold text-amber-200">
        GT
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold">Gnaoua Tours</span>
        <span className="block text-xs text-muted-foreground">Administration</span>
      </span>
    </Link>
  );
}

function Nav({ newBookings, onNavigate }: { newBookings: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="space-y-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
              active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
            )}
          >
            <Icon className={cn("size-[18px]", active ? "text-brand" : "text-muted-foreground group-hover:text-foreground")} />
            <span className="flex-1">{label}</span>
            {href === "/admin/bookings" && newBookings > 0 ? (
              <span
                className="min-w-5 rounded-full bg-blue-600 px-1.5 text-center text-[0.7rem] font-semibold leading-5 text-white"
                aria-label={`${newBookings} nouvelle${newBookings > 1 ? "s" : ""}`}
              >
                {newBookings}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer({ email }: { email: string | null }) {
  async function logout() {
    await createClient().auth.signOut();
    window.location.href = "/admin/login";
  }
  return (
    <div className="space-y-1 border-t pt-3">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
      >
        <ExternalLink className="size-[18px]" /> Voir le site
      </a>
      <div className="flex items-center gap-2 rounded-md px-2.5 py-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold uppercase text-muted-foreground">
          {(email ?? "?").slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground" title={email ?? undefined}>
          {email ?? "Connecté"}
        </span>
        <button
          type="button"
          onClick={logout}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Se déconnecter"
          title="Se déconnecter"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function AdminShell({
  children,
  email,
  newBookings,
}: {
  children: React.ReactNode;
  email: string | null;
  newBookings: number;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-sidebar px-3 py-4 lg:flex">
        <div className="mb-6 px-1.5">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Nav newBookings={newBookings} />
        </div>
        <Footer email={email} />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative rounded-md p-2 text-foreground hover:bg-secondary"
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          aria-controls="admin-menu"
        >
          <Menu className="size-5" />
          {newBookings > 0 ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-blue-600" /> : null}
        </button>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" id="admin-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-stone-900/40" aria-label="Fermer le menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-sidebar px-3 py-4 shadow-xl">
            <div className="mb-6 flex items-center justify-between px-1.5">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="rounded-md p-2 hover:bg-secondary" aria-label="Fermer le menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Nav newBookings={newBookings} onNavigate={() => setOpen(false)} />
            </div>
            <Footer email={email} />
          </div>
        </div>
      ) : null}

      <main className="lg:pl-60">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10">{children}</div>
      </main>
    </div>
  );
}
