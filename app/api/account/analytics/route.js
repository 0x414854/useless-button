import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PERIODS = new Set(["today", "7d", "30d"]);

export async function GET(request) {
  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: "Connecte-toi pour consulter tes statistiques." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "today";
  const timezone = searchParams.get("timezone") || "UTC";

  if (!PERIODS.has(period)) {
    return NextResponse.json(
      { error: "Période de statistiques invalide." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { data, error } = await supabase
    .schema("useless_button")
    .rpc("get_account_click_analytics", {
      p_period: period,
      p_timezone: timezone,
    });

  if (error) {
    console.error("Erreur de chargement des statistiques du compte:", error.message);
    return NextResponse.json(
      { error: "Impossible de charger les statistiques de clics." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { analytics: data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
