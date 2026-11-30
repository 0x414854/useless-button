import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const { data: result, error } = await supabase
    .schema("useless_button")
    .rpc("update_username", { p_username: String(body?.username || "") });

  if (error) return NextResponse.json({ error: error.message.replace(/^.*: /, "") }, { status: 400 });
  return NextResponse.json({ success: true, profile: result }, { headers: { "Cache-Control": "no-store" } });
}
