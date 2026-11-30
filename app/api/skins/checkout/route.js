import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey || !supabaseUrl || !supabaseSecret) {
    return NextResponse.json({ error: "Paiement non configuré." }, { status: 500 });
  }

  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const skinId = Number(body?.skinId);
  if (!Number.isSafeInteger(skinId) || skinId <= 0) {
    return NextResponse.json({ error: "Skin invalide." }, { status: 400 });
  }

  const auth = await createSupabaseServerClient();
  const { data: authData, error: authError } = await auth.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const admin = createClient(supabaseUrl, supabaseSecret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: skin, error: skinError } = await admin
    .schema("useless_button")
    .from("skins")
    .select("id, name, kind, price_cents, currency, active")
    .eq("id", skinId)
    .eq("active", true)
    .single();

  if (skinError || !skin) {
    return NextResponse.json({ error: "Skin introuvable." }, { status: 404 });
  }
  if (skin.kind !== "paid" || skin.price_cents <= 0) {
    return NextResponse.json({ error: "Ce skin ne peut pas être acheté." }, { status: 400 });
  }

  const { data: owned } = await admin
    .schema("useless_button")
    .from("user_skins")
    .select("skin_id")
    .eq("user_id", authData.user.id)
    .eq("skin_id", skinId)
    .maybeSingle();

  if (owned) {
    return NextResponse.json({ error: "Tu possèdes déjà ce skin." }, { status: 409 });
  }

  const stripe = new Stripe(secretKey);
  const origin = request.nextUrl.origin;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: authData.user.email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: skin.price_cents,
        product_data: { name: skin.name },
      },
    }],
    metadata: { user_id: authData.user.id, skin_id: String(skin.id) },
    success_url: `${origin}/account?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/account?payment=cancelled`,
  });

  return NextResponse.json({ url: session.url }, { headers: { "Cache-Control": "no-store" } });
}
