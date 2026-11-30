import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const action = body?.action;
  const supabase = await createSupabaseServerClient();

  if (action === "logout") {
    const { error } = await supabase.auth.signOut();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!email || !password) {
    return NextResponse.json({ error: "E-mail ou mot de passe manquant." }, { status: 400 });
  }

  if (action === "signup") {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({
      success: true,
      needsEmailConfirmation: !data.session,
      userId: data.user?.id || null,
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "login") {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return NextResponse.json({ error: "Identifiants incorrects." }, { status: 401 });
    }
    return NextResponse.json({ success: true, userId: data.user.id }, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  return NextResponse.json({ error: "Action invalide." }, { status: 400 });
}
