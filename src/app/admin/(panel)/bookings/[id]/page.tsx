import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatusBadge } from "@/components/admin/kit";
import { BookingStatusSelect } from "@/components/admin/booking-status-select";
import { fullDate, plural, replyUrl } from "@/lib/admin";
import type { BookingStatus } from "@/types/booking";

export const metadata: Metadata = { title: "Demande" };
export const dynamic = "force-dynamic";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) notFound();
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("bookings")
    .select("id, full_name, email, phone, group_size, message, origin_country, status, created_at, program_id, programs(title, slug)")
    .eq("id", id)
    .maybeSingle();
  if (!b) notFound();

  const program = b.programs as unknown as { title: string; slug: string } | null;
  const status = b.status as BookingStatus;
  const wa = replyUrl(b.phone, b.full_name);
  const origin = !b.origin_country || b.origin_country === "INTL" ? "Hors Algérie" : b.origin_country === "DZ" ? "Algérie" : b.origin_country;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/bookings", label: "Réservations" }}
        title={b.full_name}
        badge={<StatusBadge status={status} />}
        description={`Demande reçue le ${fullDate(b.created_at)}.`}
        actions={
          <>
            {b.phone ? (
              <Button variant="outline" asChild>
                <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>
                  <Phone /> Appeler
                </a>
              </Button>
            ) : null}
            {wa ? (
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> Répondre sur WhatsApp
                </a>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <Panel title="La demande" bodyClassName="py-1">
            <dl className="divide-y">
              <Row label="Voyage">
                {program ? (
                  <Link href={`/admin/programs/${b.program_id}`} className="font-medium hover:underline">
                    {program.title}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Pas encore choisi</span>
                )}
              </Row>
              <Row label="Voyageurs">{plural(b.group_size ?? 1, "personne")}</Row>
              <Row label="Période souhaitée">{b.message ? <span className="whitespace-pre-wrap">{b.message}</span> : <span className="text-muted-foreground">Non précisée</span>}</Row>
              <Row label="Depuis">{origin}</Row>
            </dl>
          </Panel>

          <Panel title="Contact" bodyClassName="py-1">
            <dl className="divide-y">
              <Row label="Téléphone">
                {b.phone ? <span className="font-medium tabular-nums">{b.phone}</span> : <span className="text-muted-foreground">Non indiqué</span>}
              </Row>
              {b.email ? (
                <Row label="E-mail">
                  <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1.5 hover:underline">
                    <Mail className="size-3.5" /> {b.email}
                  </a>
                </Row>
              ) : null}
            </dl>
          </Panel>
        </div>

        <Panel title="Suivi" description="Où en êtes-vous avec ce client ?" bodyClassName="p-2">
          <BookingStatusSelect bookingId={b.id} currentStatus={status} />
        </Panel>
      </div>
    </>
  );
}
