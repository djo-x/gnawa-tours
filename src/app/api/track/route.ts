import { createClient } from "@supabase/supabase-js";
import {
  buildEvent,
  clientIp,
  clientKey,
  isAdminRequest,
  isBot,
  overLimit,
  trackSchema,
} from "@/lib/analytics";

// Always answer 204 and never say why an event was dropped: the tracker does not wait for it.
const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const { headers } = request;
  const ua = headers.get("user-agent");
  if (isBot(ua) || isAdminRequest(headers.get("cookie"))) return done();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return done();

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return done();
  }
  if (raw.length > 2000) return done();

  let body;
  try {
    body = trackSchema.safeParse(JSON.parse(raw));
  } catch {
    return done();
  }
  if (!body.success) return done();

  const key = clientKey(clientIp(headers), ua ?? "", headers.get("host") ?? "");
  if (overLimit(key)) return done();

  try {
    // A plain anon client: no session cookie, the function itself is the only way in.
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase.rpc("analytics_track", { e: buildEvent(body.data, headers), client_key: key });
    if (error) console.error("[track] failed:", error.message);
  } catch (err) {
    console.error("[track] unexpected error:", err instanceof Error ? err.message : err);
  }
  return done();
}
