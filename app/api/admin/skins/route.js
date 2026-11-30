import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/utils/supabase/supabase-admin";
import { validateSkinConfig } from "@/app/admin/skins/skinValidation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const url = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const supabase =
  url && secret
    ? createClient(url, secret, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

const SKIN_SELECT =
  "id, slug, name, kind, price_cents, currency, asset_url, active, config, required_clicks, created_at";

export async function GET() {
  const { user, response } = await requireAdmin();
  if (!user) return response;
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const { data, error } = await supabase
    .schema("useless_button")
    .from("skins")
    .select(SKIN_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(
    { skins: data || [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function bodyAndAdmin(request) {
  const { user, response } = await requireAdmin();
  if (!user) return { user: null, response };

  let body;
  try {
    body = await request.json();
  } catch {
    return {
      user,
      response: NextResponse.json({ error: "JSON invalide." }, { status: 400 }),
    };
  }
  return { user, body };
}

function validate(body) {
  const name = String(body?.name || "").trim().slice(0, 40);
  const slug = String(body?.slug || "").trim().toLowerCase();
  const kind = body?.kind === "paid" ? "paid" : "free";
  const priceCents =
    kind === "paid" ? Math.max(0, Math.round(Number(body?.priceCents || 0))) : 0;
  const requiredClicks = Number(body?.requiredClicks ?? 0);

  if (name.length < 2) {
    return { error: "Le nom doit contenir au moins 2 caractères." };
  }
  if (!/^[a-z0-9_-]{2,40}$/.test(slug)) {
    return {
      error: "Identifiant invalide (lettres, chiffres, tirets ou underscores).",
    };
  }
  if (kind === "paid" && (priceCents < 1 || priceCents > 100000)) {
    return { error: "Le prix doit être compris entre 0,01 € et 1000 €." };
  }
  if (
    !Number.isSafeInteger(requiredClicks) ||
    requiredClicks < 0 ||
    requiredClicks > 10000000
  ) {
    return { error: "Le nombre de clics requis est invalide." };
  }

  const configResult = validateSkinConfig(body?.config || {});
  if (configResult.error) return { error: configResult.error };

  return {
    name,
    slug,
    kind,
    priceCents,
    requiredClicks: kind === "free" ? requiredClicks : 0,
    config: configResult.config,
  };
}

export async function POST(request) {
  const checked = await bodyAndAdmin(request);
  if (!checked.user) return checked.response;
  if (checked.response) return checked.response;
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const valid = validate(checked.body);
  if (valid.error) return NextResponse.json({ error: valid.error }, { status: 400 });

  const { data, error } = await supabase
    .schema("useless_button")
    .from("skins")
    .insert({
      slug: valid.slug,
      name: valid.name,
      kind: valid.kind,
      price_cents: valid.priceCents,
      required_clicks: valid.requiredClicks,
      currency: "EUR",
      active: true,
      config: valid.config,
    })
    .select("id, slug, name, kind, price_cents, required_clicks, config, active")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: error.code === "23505" ? 409 : 500 },
    );
  }

  if (valid.kind === "free") {
    const { data: profiles } = await supabase
      .schema("useless_button")
      .from("profiles")
      .select("id");
    if (profiles?.length) {
      await supabase
        .schema("useless_button")
        .from("user_skins")
        .upsert(
          profiles.map((profile) => ({ user_id: profile.id, skin_id: data.id })),
          { onConflict: "user_id,skin_id", ignoreDuplicates: true },
        );
    }
  }

  return NextResponse.json({ skin: data }, { status: 201 });
}

export async function PATCH(request) {
  const checked = await bodyAndAdmin(request);
  if (!checked.user) return checked.response;
  if (checked.response) return checked.response;
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });
  }

  const body = checked.body;
  const update = {};
  if (typeof body.active === "boolean") update.active = body.active;

  if (!Object.hasOwn(body, "active") || body.name !== undefined) {
    const valid = validate(body);
    if (valid.error) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }
    Object.assign(update, {
      name: valid.name,
      slug: valid.slug,
      kind: valid.kind,
      price_cents: valid.priceCents,
      required_clicks: valid.requiredClicks,
      currency: "EUR",
      config: valid.config,
    });
  }

  const { data, error } = await supabase
    .schema("useless_button")
    .from("skins")
    .update(update)
    .eq("id", id)
    .select(SKIN_SELECT)
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: error.code === "23505" ? 409 : 500 },
    );
  }
  return NextResponse.json({ skin: data });
}

export async function DELETE(request) {
  const { user, response } = await requireAdmin();
  if (!user) return response;
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });
  }

  const { error } = await supabase
    .schema("useless_button")
    .from("skins")
    .delete()
    .eq("id", id);

  if (error?.code === "23503") {
    return NextResponse.json({ error: "skin_in_use" }, { status: 409 });
  }
  if (error) {
    console.error("Erreur suppression du skin:", error.message);
    return NextResponse.json(
      { error: "Impossible de supprimer ce skin." },
      { status: 500 },
    );
  }
  return NextResponse.json({ success: true });
}
