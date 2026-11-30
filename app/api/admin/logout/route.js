import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/supabase-admin";

export const runtime = "nodejs";

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Origine non autorisée." },
      { status: 403 },
    );
  }

  const supabase = await createSupabaseServerClient();

  await supabase.auth.signOut();

  return NextResponse.json(
    { success: true },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
