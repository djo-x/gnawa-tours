import type { Metadata } from "next";
import { BookingsBoard, type BookingListItem } from "@/components/admin/bookings-board";
import { PageHeader } from "@/components/admin/kit";
import { BOOKING_STATUSES } from "@/lib/admin";
import type { BookingStatus } from "@/types/booking";

export const metadata: Metadata = { title: "Réservations" };
export const dynamic = "force-dynamic";

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut } = await searchParams;
  const initialStatus = BOOKING_STATUSES.includes(statut as BookingStatus) ? (statut as BookingStatus) : "all";

  let bookings: BookingListItem[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("bookings")
      .select("id, full_name, phone, email, group_size, message, status, origin_country, created_at, programs(title)")
      .order("created_at", { ascending: false });
    bookings = (data ?? []).map((b) => ({
      ...(b as unknown as Omit<BookingListItem, "program_title">),
      program_title: (b.programs as unknown as { title?: string } | null)?.title ?? null,
    }));
  }

  return (
    <>
      <PageHeader
        title="Réservations"
        description="Chaque demande envoyée depuis le site. Répondez sur WhatsApp, puis changez le statut pour suivre où vous en êtes."
      />
      <BookingsBoard bookings={bookings} initialStatus={initialStatus} />
    </>
  );
}
