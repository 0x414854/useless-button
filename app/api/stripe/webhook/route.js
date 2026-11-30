import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

  if (!secretKey || !webhookSecret || !supabaseUrl || !supabaseSecret) {
    return NextResponse.json({ error: "Stripe webhook non configuré." }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature manquante." }, { status: 400 });

  let event;
  try {
    const stripe = new Stripe(secretKey);
    const payload = await request.text();
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    return NextResponse.json({ error: `Signature invalide: ${error.message}` }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object;
  if (session.payment_status !== "paid") {
    return NextResponse.json({ received: true });
  }

  const userId = session.metadata?.user_id;
  const skinId = Number(session.metadata?.skin_id);
  if (!userId || !Number.isSafeInteger(skinId)) {
    return NextResponse.json({ error: "Métadonnées de paiement invalides." }, { status: 400 });
  }

  const admin = createClient(supabaseUrl, supabaseSecret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: skin, error: skinError } = await admin
    .schema("useless_button")
    .from("skins")
    .select("id, kind, active")
    .eq("id", skinId)
    .eq("kind", "paid")
    .eq("active", true)
    .single();

  if (skinError || !skin) {
    return NextResponse.json({ error: "Skin payé introuvable." }, { status: 404 });
  }

  const { error: purchaseError } = await admin
    .schema("useless_button")
    .from("skin_purchases")
    .upsert({
      stripe_session_id: session.id,
      user_id: userId,
      skin_id: skinId,
      amount_cents: session.amount_total || 0,
      currency: session.currency || "eur",
      status: "paid",
    }, { onConflict: "stripe_session_id" });

  if (purchaseError) {
    console.error("Stripe: impossible d’enregistrer l’achat", purchaseError);
    return NextResponse.json({ error: "Impossible d’enregistrer l’achat." }, { status: 500 });
  }

  const { error: ownershipError } = await admin
    .schema("useless_button")
    .from("user_skins")
    .upsert({ user_id: userId, skin_id: skinId }, {
      onConflict: "user_id,skin_id",
      ignoreDuplicates: true,
    });

  if (ownershipError) {
    console.error("Stripe: impossible d’attribuer le skin", ownershipError);
    return NextResponse.json({ error: "Impossible d’attribuer le skin." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
