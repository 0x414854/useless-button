import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

const supabase =
  supabaseUrl && supabaseSecretKey
    ? createClient(supabaseUrl, supabaseSecretKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request) {
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const browserId = request.nextUrl.searchParams.get("browserId");

  if (!browserId || !UUID_PATTERN.test(browserId)) {
    return NextResponse.json(
      { error: "Identifiant de navigateur invalide." },
      { status: 400 },
    );
  }

  const authClient = await createSupabaseServerClient();
  const { data: authData } = await authClient.auth.getUser();
  const [unifiedResult, existingResult, profileResult] = await Promise.all([
    supabase
      .schema("useless_button")
      .rpc("get_unified_leaderboard", {
        p_user_id: authData.user?.id || null,
        p_browser_id: browserId,
      }),
    supabase
      .schema("useless_button")
      .rpc("get_leaderboards", { p_browser_id: browserId }),
    authData.user
      ? supabase
          .schema("useless_button")
          .from("profiles")
          .select("username")
          .eq("id", authData.user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (unifiedResult.error || existingResult.error || profileResult.error) {
    const unifiedFunctionMissing = unifiedResult.error?.code === "PGRST202";
    console.error(
      "Erreur lecture classements:",
      unifiedFunctionMissing
        ? "La fonction get_unified_leaderboard est absente du cache Supabase. Appliquez la migration 20261129000300_unified_account_visitor_leaderboard.sql."
        : unifiedResult.error?.message ||
            existingResult.error?.message ||
            profileResult.error?.message,
    );
    return NextResponse.json(
      {
        error: unifiedFunctionMissing
          ? "La migration du classement unifié doit être appliquée dans Supabase."
          : "Impossible de charger le classement.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const daily = Array.isArray(existingResult.data.daily)
    ? existingResult.data.daily.map((entry) => ({ ...entry }))
    : [];
  const dailyViewerRank = Number(existingResult.data.viewer?.daily?.rank);
  const username = profileResult.data?.username?.trim();
  if (username && Number.isSafeInteger(dailyViewerRank) && dailyViewerRank > 0) {
    const viewerDailyEntry = daily.find(
      (entry) => Number(entry.rank) === dailyViewerRank,
    );
    if (viewerDailyEntry) viewerDailyEntry.label = username;
  }

  return NextResponse.json(
    {
      topAccounts: unifiedResult.data.topAccounts,
      daily,
      countries: existingResult.data.countries,
      viewer: {
        ...existingResult.data.viewer,
        account: unifiedResult.data.viewer,
      },
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
