import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  if (!UUID_PATTERN.test(body?.browserId || "")) {
    return NextResponse.json({ error: "Identifiant de navigateur invalide." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const { data: result, error } = await supabase
    .schema("useless_button")
    .rpc("claim_browser", { p_browser_id: body.browserId });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const timezone =
    typeof body.timezone === "string" && body.timezone.length <= 100
      ? body.timezone
      : "UTC";
  const { data: stats, error: statsError } = await supabase
    .schema("useless_button")
    .rpc("get_account_click_stats", { p_timezone: timezone });

  if (statsError) {
    console.error("Erreur lecture statistiques après réclamation:", statsError.message);
    return NextResponse.json(
      { error: "Impossible de charger les statistiques du compte." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ...result, stats },
    { headers: { "Cache-Control": "no-store" } },
  );
}
