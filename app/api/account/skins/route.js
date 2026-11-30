import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAdminUser,
} from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

const adminClient =
  supabaseUrl && supabaseSecret
    ? createClient(supabaseUrl, supabaseSecret, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

export async function GET() {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const adminUser = await getAdminUser();
  const isAdmin = adminUser?.id === data.user.id;

  const { data: result, error: rpcError } = await supabase
    .schema("useless_button")
    .rpc("get_my_skins");

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 400 });
  }

  return NextResponse.json(
    {
      ...result,
      isAdmin,
      skins: (result.skins || []).map((skin) => ({
        ...skin,
        unlocked: isAdmin || skin.unlocked,
        owned: isAdmin || skin.owned,
      })),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request) {
  // Vérification de l'origine
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Origine non autorisée." },
      { status: 403 },
    );
  }

  // Lecture du body
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  // Vérification de la session
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  // Validation du skin
  const skinId = Number(body?.skinId);

  if (!Number.isSafeInteger(skinId) || skinId <= 0) {
    return NextResponse.json({ error: "Skin invalide." }, { status: 400 });
  }

  // Vérification admin
  const adminUser = await getAdminUser();
  const isAdmin = adminUser?.id === data.user.id;

  // ==========================================
  // ADMIN : peut sélectionner n'importe quel skin
  // ==========================================
  if (isAdmin) {
    if (!adminClient) {
      return NextResponse.json(
        { error: "Configuration Supabase manquante." },
        { status: 500 },
      );
    }

    // Vérifie que le skin existe et est actif
    const { data: skin, error: skinError } = await adminClient
      .schema("useless_button")
      .from("skins")
      .select("id")
      .eq("id", skinId)
      .eq("active", true)
      .maybeSingle();

    if (skinError) {
      console.error("Erreur vérification du skin admin:", skinError.message);

      return NextResponse.json(
        { error: "Impossible de sélectionner ce skin." },
        { status: 500 },
      );
    }

    if (!skin) {
      return NextResponse.json({ error: "Skin introuvable." }, { status: 404 });
    }

    // Mise à jour du profil avec le client privilégié
    const { error: updateError } = await adminClient
      .schema("useless_button")
      .from("profiles")
      .update({ selected_skin_id: skinId })
      .eq("id", data.user.id);

    if (updateError) {
      console.error("Erreur sélection du skin admin:", updateError.message);

      return NextResponse.json(
        { error: "Impossible de sélectionner ce skin." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { selectedSkinId: skinId },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // ==========================================
  // UTILISATEUR NORMAL : skins possédés
  // ==========================================

  let { data: result, error } = await supabase
    .schema("useless_button")
    .rpc("select_owned_skin", {
      p_skin_id: skinId,
    });

  // Si le skin n'est pas possédé, essaie un skin gratuit
  if (error) {
    ({ data: result, error } = await supabase
      .schema("useless_button")
      .rpc("select_free_skin", {
        p_skin_id: skinId,
      }));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
