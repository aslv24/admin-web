import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type SuperAdminAuthorization =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

export async function authorizeSuperAdmin(
  request: NextRequest
): Promise<SuperAdminAuthorization> {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  const { data, error } = await supabaseAdmin.auth.getUser(match[1]);
  if (error || !data.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 }),
    };
  }

  const { data: platformAdmin, error: membershipError } = await supabaseAdmin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", data.user.id)
    .eq("role", "super_admin")
    .maybeSingle();

  if (membershipError) {
    console.error("Super Admin membership check failed:", membershipError.message);
    return {
      ok: false,
      response: NextResponse.json({ error: "Unable to verify administrator access." }, { status: 500 }),
    };
  }

  if (!platformAdmin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Super Admin access is required." }, { status: 403 }),
    };
  }

  return { ok: true, userId: data.user.id };
}

