import { AdminShell } from "@/components/admin/sidebar";

/** Logged-in admin pages: sidebar, and the number of new requests shown next to Réservations. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  let email: string | null = null;
  let newBookings = 0;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const [{ data: auth }, { count }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "new"),
    ]);
    email = auth.user?.email ?? null;
    newBookings = count ?? 0;
  }

  return (
    <AdminShell email={email} newBookings={newBookings}>
      {children}
    </AdminShell>
  );
}
