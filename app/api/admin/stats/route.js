import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

const supabaseAdmin =
  supabaseUrl && supabaseSecretKey
    ? createClient(supabaseUrl, supabaseSecretKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

const VALID_PERIODS = ["24h", "7d", "1m", "1y", "total"];

export async function GET(request) {
  const { response } = await requireAdmin();

  if (response) {
    return response;
  }

  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const searchParams = request.nextUrl.searchParams;

  const period = searchParams.get("period") || "7d";
  const timezone = process.env.ANALYTICS_TIME_ZONE || "Australia/Brisbane";

  if (!VALID_PERIODS.includes(period)) {
    return NextResponse.json({ error: "Période invalide." }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .schema("useless_button")
    .rpc("get_admin_stats", {
      p_period: period,
      p_timezone: timezone,
    });

  if (error) {
    console.error("Erreur statistiques admin:", error.message);

    return NextResponse.json(
      { error: "Impossible de récupérer les statistiques." },
      { status: 500 },
    );
  }

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
