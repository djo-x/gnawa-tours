import { NextResponse } from "next/server";
import { z } from "zod";
import { getGeoCountryFromHeaders } from "@/lib/geo";
import { digitsOnly } from "@/lib/site";

const bookingSchema = z.object({
  full_name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => digitsOnly(v).length >= 9, "Indiquez un numéro de téléphone complet."),
  program_id: z.union([z.literal(""), z.uuid()]).optional().default(""),
  group_size: z.coerce.number().int().min(1).max(20).default(2),
  message: z.string().trim().max(200).optional().default(""),
  website: z.string().max(200).optional().default(""), // honeypot: people leave it empty
});

const GENERIC_ERROR = "Votre demande n’a pas pu être enregistrée.";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Demande invalide." }, { status: 400 });
  }
  const data = parsed.data;

  // A bot filled the hidden field: answer as usual, save nothing.
  if (data.website) return NextResponse.json({ success: true });

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ success: true });
  }

  try {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    // No .select() after the insert: visitors may insert bookings but not read them,
    // and asking for the row back makes Postgres refuse the whole insert.
    const { error } = await supabase.from("bookings").insert({
      full_name: data.full_name,
      email: null,
      phone: data.phone,
      program_id: data.program_id || null,
      group_size: data.group_size,
      message: data.message || null,
      origin_country: getGeoCountryFromHeaders(request.headers) || "INTL",
      status: "new",
    });
    if (error) {
      console.error("[bookings] insert failed:", error.message);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[bookings] unexpected error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
