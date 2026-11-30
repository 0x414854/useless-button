import { NextResponse } from "next/server";
import { createSupabaseServerClient, getAdminUser } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  }

  const { data: profile, error: profileError } = await supabase
    .schema("useless_button")
    .rpc("get_my_profile");

  const timezone = new URL(request.url).searchParams.get("timezone") || "UTC";
  const { data: stats, error: statsError } = await supabase
    .schema("useless_button")
    .rpc("get_account_click_stats", { p_timezone: timezone });

  const adminUser = await getAdminUser();

  return NextResponse.json({
    user: { id: data.user.id, email: data.user.email },
    profile: profileError ? null : profile,
    stats: statsError ? null : stats,
    isAdmin: Boolean(adminUser && adminUser.id === data.user.id),
  }, { headers: { "Cache-Control": "no-store" } });
}
