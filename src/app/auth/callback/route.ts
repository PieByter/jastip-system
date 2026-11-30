import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Callback OAuth / magic link Supabase.
 * Daftarkan URL ini di Supabase -> Authentication -> URL Configuration:
 *   http://localhost:3000/auth/callback
 *   https://<domain>/auth/callback
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/orders";

  // Cegah open redirect: hanya path internal.
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/orders";

  if (!code) {
    return NextResponse.redirect(`${origin}/?auth=login&error=missing_code`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${origin}/?auth=login&error=${encodeURIComponent(error.code ?? "auth_failed")}`,
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
