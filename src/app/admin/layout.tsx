import type { Metadata } from "next";
import { inter } from "@/styles/admin-fonts";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration Gnaoua Tours" },
  robots: { index: false, follow: false },
};

// The font variable also goes on :root, so dialogs and menus rendered in portals keep it.
const fontVars = `:root{--font-admin:${inter.style.fontFamily}}body{font-family:var(--font-admin),system-ui,sans-serif}`;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${inter.variable} min-h-screen bg-background font-sans text-foreground`}>
      <style>{fontVars}</style>
      {children}
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
