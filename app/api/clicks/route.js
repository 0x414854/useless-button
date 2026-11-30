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

const authUserCache = new Map();
const AUTH_CACHE_MS = 60_000;

function jsonError(message, status) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}

function isValidUuid(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

export async function GET(request) {
  if (!supabase) {
    return jsonError("Configuration Supabase manquante.", 500);
  }

  const browserId = request.nextUrl.searchParams.get("browserId");
  if (browserId && !isValidUuid(browserId)) {
    return jsonError("Identifiant de navigateur invalide.", 400);
  }

  const { data, error } = await supabase
    .schema("useless_button")
    .rpc("get_global_clicks");

  if (error) {
    console.error("Erreur lecture compteur:", error.message);
    return jsonError("Impossible de lire le compteur.", 500);
  }

  let browserTotal = null;
  if (browserId) {
    const { data: visitor, error: visitorError } = await supabase
      .schema("useless_button")
      .from("visitors")
      .select("total_clicks")
      .eq("browser_id", browserId)
      .maybeSingle();

    if (visitorError) {
      console.error("Erreur lecture compteur navigateur:", visitorError.message);
      return jsonError("Impossible de lire le compteur du navigateur.", 500);
    }

    browserTotal =
      visitor?.total_clicks == null ? null : Number(visitor.total_clicks);
  }

  return NextResponse.json(
    { total: Number(data), browserTotal },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request) {
  if (!supabase) {
    return jsonError("Configuration Supabase manquante.", 500);
  }

  if (!isSameOrigin(request)) {
    return jsonError("Origine non autorisée.", 403);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return jsonError("Corps JSON invalide.", 400);
  }

  const browserId = body?.browserId;

  if (!isValidUuid(browserId)) {
    return jsonError("Identifiant de navigateur invalide.", 400);
  }

  const headerCountry = request.headers.get("x-vercel-ip-country");
  const countryCode =
    headerCountry && /^[A-Za-z]{2}$/.test(headerCountry)
      ? headerCountry.toUpperCase()
      : null;

  const authCookieKey = request.headers.get("cookie") || "anonymous";
  const cachedAuth = authUserCache.get(authCookieKey);
  let userId = null;

  if (cachedAuth && cachedAuth.expiresAt > Date.now()) {
    userId = cachedAuth.userId;
  } else {
    const authClient = await createSupabaseServerClient();
    const { data: authData } = await authClient.auth.getUser();
    userId = authData.user?.id || null;
    authUserCache.set(authCookieKey, {
      userId,
      expiresAt: Date.now() + AUTH_CACHE_MS,
    });

    if (authUserCache.size > 10_000) {
      const oldestKey = authUserCache.keys().next().value;
      authUserCache.delete(oldestKey);
    }
  }

  const { data, error } = userId
    ? await supabase
        .schema("useless_button")
        .rpc("record_account_click", {
          p_browser_id: browserId,
          p_country_code: countryCode,
          p_user_id: userId,
        })
    : await supabase
        .schema("useless_button")
        .rpc("record_click", {
          p_browser_id: browserId,
          p_country_code: countryCode,
        });

  if (error) {
    console.error("Erreur incrémentation:", error.message);
    return jsonError("Le clic n'a pas pu être enregistré.", 500);
  }

  return NextResponse.json(
    {
      total: Number(data.global_total),
      browserTotal: Number(data.user_total),
      accountTotal: Number(data.account_total),
      dailyTotal: Number(data.daily_total),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
