import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/utils/supabase/supabase-admin";
import {
  MAX_SKIN_ASSET_BYTES,
  prepareSkinAsset,
} from "@/app/admin/skins/skinAssetValidation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
const supabase =
  supabaseUrl && supabaseSecret
    ? createClient(supabaseUrl, supabaseSecret, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

export async function POST(request) {
  const { user, response } = await requireAdmin();
  if (!user) return response;
  if (!supabase) {
    return NextResponse.json(
      { error: "Configuration Supabase manquante." },
      { status: 500 },
    );
  }

  const requestSize = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(requestSize) &&
    requestSize > MAX_SKIN_ASSET_BYTES + 128 * 1024
  ) {
    return NextResponse.json(
      { error: "Un fichier ne peut pas dépasser 5 Mo." },
      { status: 413 },
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Formulaire d’upload invalide." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (
    !file ||
    typeof file === "string" ||
    typeof file.arrayBuffer !== "function" ||
    typeof file.name !== "string"
  ) {
    return NextResponse.json(
      { error: "Sélectionne un fichier PNG, WebP, GIF ou SVG." },
      { status: 400 },
    );
  }
  if (file.size > MAX_SKIN_ASSET_BYTES) {
    return NextResponse.json(
      { error: "Un fichier ne peut pas dépasser 5 Mo." },
      { status: 413 },
    );
  }

  const prepared = prepareSkinAsset(
    file.name,
    file.type,
    Buffer.from(await file.arrayBuffer()),
  );
  if (prepared.error) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const storagePath = `icons/${randomUUID()}.${prepared.extension}`;
  const { error } = await supabase.storage
    .from("skin-assets")
    .upload(storagePath, prepared.bytes, {
      contentType: prepared.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    return NextResponse.json(
      {
        error: `Impossible d’enregistrer le fichier dans Supabase Storage : ${error.message}`,
      },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      storagePath,
      mimeType: prepared.mimeType,
      size: prepared.bytes.length,
    },
    { status: 201 },
  );
}
