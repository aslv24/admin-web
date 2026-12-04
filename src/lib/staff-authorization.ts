import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getVerifiedUser, resolveBranchActor } from "@/lib/staff-access";

export type BranchAdminActor = {
  userId: string;
  role: "branch_admin";
  venueId: string;
};

export type BranchAdminAuthorization =
  | { ok: true; actor: BranchAdminActor }
  | { ok: false; response: NextResponse };

export async function authorizeBranchAdmin(request: NextRequest): Promise<BranchAdminAuthorization> {
  const user = await getVerifiedUser(request.headers.get("authorization"), async (token: string) => {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    return error ? null : data.user ? { id: data.user.id } : null;
  });
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: "Invalid or expired session." }, { status: 401 }) };
  }

  const userId = user.id;
  const [membershipResult, platformAdminResult] = await Promise.all([
    supabaseAdmin
      .from("branch_memberships")
      .select("user_id, role, venue_id")
      .eq("user_id", userId)
      .maybeSingle(),
    supabaseAdmin
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (membershipResult.error || platformAdminResult.error) {
    console.error("Staff authorization lookup failed.");
    return { ok: false, response: NextResponse.json({ error: "Unable to verify venue access." }, { status: 500 }) };
  }

  if (platformAdminResult.data) {
    return { ok: false, response: NextResponse.json({ error: "Branch Admin access is required." }, { status: 403 }) };
  }

  const resolved = resolveBranchActor(membershipResult.data, userId);

  if (!resolved || resolved.role !== "branch_admin") {
    return { ok: false, response: NextResponse.json({ error: "Branch Admin access is required." }, { status: 403 }) };
  }

  return { ok: true, actor: resolved as BranchAdminActor };
}
