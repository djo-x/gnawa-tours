import { AdminSidebar } from "@/components/admin/sidebar";
import { bodoni, spaceGrotesk } from "@/styles/admin-fonts";
import { Toaster } from "@/components/ui/sonner";

// Font variables on :root too, so dialogs and menus rendered in portals keep the admin fonts.
const fontVars = `:root{--font-bodoni:${bodoni.style.fontFamily};--font-space:${spaceGrotesk.style.fontFamily}}body{font-family:var(--font-space),system-ui,sans-serif}`;

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${bodoni.variable} ${spaceGrotesk.variable} min-h-screen bg-background font-sans`}>
      <style>{fontVars}</style>
      <AdminSidebar />
      <main className="relative min-h-screen overflow-x-hidden px-4 pb-12 pt-20 md:pl-[var(--admin-sidebar-width)] md:pr-8 md:pt-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,rgba(215,167,93,0.15),transparent_35%)]" />
        {children}
      </main>
      <Toaster />
    </div>
  );
}
