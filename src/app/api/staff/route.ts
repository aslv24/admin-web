import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { authorizeBranchAdmin } from "@/lib/staff-authorization";
import { mayInviteStaff, mayManageStaffTarget } from "@/lib/staff-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashStaffInvitationToken } from "@/lib/staff-invitations";

type StaffTarget = {
  id: string;
  name: string;
  email: string;
  role: "staff";
  venue_id: string;
  created_at: string;
};

type StaffProfile = { id: string; display_name: string; created_at: string };

async function getStaffTarget(
  id: string,
  actor: { userId: string; role: "branch_admin"; venueId: string }
) {
  const [profileResult, membershipResult] = await Promise.all([
    supabaseAdmin.from("profiles").select("id, display_name, created_at").eq("id", id).maybeSingle(),
    supabaseAdmin
      .from("branch_memberships")
      .select("user_id, role, venue_id, created_by, created_at")
      .eq("user_id", id)
      .maybeSingle(),
  ]);

  if (profileResult.error || membershipResult.error) {
    return { error: true as const, profile: null, membership: null };
  }

  if (!mayManageStaffTarget(
    actor,
    membershipResult.data,
    profileResult.data
  )) {
    return { error: false as const, profile: null, membership: null };
  }

  return {
    error: false as const,
    profile: profileResult.data as StaffProfile,
    membership: membershipResult.data,
  };
}

export async function GET(request: NextRequest) {
  const authorization = await authorizeBranchAdmin(request);
  if (!authorization.ok) return authorization.response;
  const { actor } = authorization;

  const [membershipResult, invitationResult] = await Promise.all([
    supabaseAdmin
      .from("branch_memberships")
      .select("user_id")
      .eq("venue_id", actor.venueId)
      .eq("role", "staff"),
    supabaseAdmin
      .from("staff_invitations")
      .select("id, name, email, venue_id, created_at, expires_at")
      .eq("venue_id", actor.venueId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);

  if (membershipResult.error || invitationResult.error) {
    console.error("Staff management data lookup failed.");
    return NextResponse.json({ error: "Staff data could not be loaded." }, { status: 500 });
  }

  const memberIds = (membershipResult.data ?? []).map((membership) => membership.user_id);
  let staff: StaffTarget[] = [];
  if (memberIds.length) {
    const profilesResult = await supabaseAdmin
      .from("profiles")
      .select("id, display_name, created_at")
      .in("id", memberIds)
      .order("created_at", { ascending: false });

    if (profilesResult.error) {
      console.error("Staff profile lookup failed.");
      return NextResponse.json({ error: "Staff data could not be loaded." }, { status: 500 });
    }
    const profiles = (profilesResult.data ?? []) as StaffProfile[];
    if (profiles.length !== memberIds.length) {
      console.error("A Staff membership is missing its profile.");
      return NextResponse.json({ error: "Staff data could not be loaded." }, { status: 500 });
    }
    const authUsers = await Promise.all(profiles.map((profile) => supabaseAdmin.auth.admin.getUserById(profile.id)));
    if (authUsers.some((result) => result.error || !result.data.user?.email)) {
      console.error("Staff Auth identity lookup failed.");
      return NextResponse.json({ error: "Staff data could not be loaded." }, { status: 500 });
    }
    staff = profiles.map((profile, index) => ({
      id: profile.id,
      name: profile.display_name,
      email: authUsers[index].data.user!.email!,
      role: "staff",
      venue_id: actor.venueId,
      created_at: profile.created_at,
    }));
  }

  return NextResponse.json(
    { staff, invitations: invitationResult.data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const authorization = await authorizeBranchAdmin(request);
  if (!authorization.ok) return authorization.response;
  const { actor } = authorization;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid invitation details." }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  if (!mayInviteStaff(actor, payload)) {
    return NextResponse.json({ error: "User, role, and venue are assigned by server authorization." }, { status: 400 });
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid name and email address." }, { status: 400 });
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashStaffInvitationToken(rawToken);
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + 48 * 60 * 60 * 1000);
  const { data, error } = await supabaseAdmin
    .from("staff_invitations")
    .insert({
      name,
      email,
      role: "staff",
      venue_id: actor.venueId,
      token_hash: tokenHash,
      created_by: actor.userId,
      created_at: createdAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
    .select("id, name, email, venue_id, created_at, expires_at")
    .single();

  if (error || !data) {
    console.error("Staff invitation could not be stored.");
    return NextResponse.json({ error: "Staff invitation could not be created." }, { status: 500 });
  }

  return NextResponse.json({
    invitation: data,
    invitePath: `/staff/invite/${rawToken}`,
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const authorization = await authorizeBranchAdmin(request);
  if (!authorization.ok) return authorization.response;
  const { actor } = authorization;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid staff details." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (Object.hasOwn(payload, "role") || Object.hasOwn(payload, "venue_id")) {
    return NextResponse.json({ error: "Staff role and venue cannot be changed here." }, { status: 403 });
  }
  const id = typeof payload.id === "string" ? payload.id : "";
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (!id || !name || name.length > 120) {
    return NextResponse.json({ error: "Enter a valid staff ID and name." }, { status: 400 });
  }

  const target = await getStaffTarget(id, actor);
  if (target.error) return NextResponse.json({ error: "Staff record could not be verified." }, { status: 500 });
  if (!target.profile) return NextResponse.json({ error: "Staff member not found in your venue." }, { status: 404 });

  const { data: updated, error } = await supabaseAdmin
    .from("profiles")
    .update({ display_name: name })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Staff profile update failed.");
    return NextResponse.json({ error: "Staff profile could not be updated." }, { status: 500 });
  }
  if (!updated) return NextResponse.json({ error: "Staff member not found in your venue." }, { status: 404 });

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const authorization = await authorizeBranchAdmin(request);
  if (!authorization.ok) return authorization.response;
  const { actor } = authorization;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const id = body && typeof body === "object" && !Array.isArray(body) && typeof (body as { id?: unknown }).id === "string"
    ? (body as { id: string }).id
    : "";
  if (!id) return NextResponse.json({ error: "Staff ID is required." }, { status: 400 });

  const target = await getStaffTarget(id, actor);
  if (target.error) return NextResponse.json({ error: "Staff record could not be verified." }, { status: 500 });
  if (!target.profile || !target.membership) {
    return NextResponse.json({ error: "Staff member not found in your venue." }, { status: 404 });
  }

  const membershipDelete = await supabaseAdmin
    .from("branch_memberships")
    .delete()
    .eq("user_id", id)
    .eq("venue_id", actor.venueId)
    .eq("role", "staff")
    .select("user_id, venue_id, role, created_by, created_at")
    .maybeSingle();
  if (membershipDelete.error || !membershipDelete.data) {
    return NextResponse.json({ error: "Staff membership could not be removed." }, { status: 500 });
  }

  const authDelete = await supabaseAdmin.auth.admin.deleteUser(id);
  if (authDelete.error) {
    const membershipRestore = await supabaseAdmin.from("branch_memberships").insert(membershipDelete.data);
    if (membershipRestore.error) console.error("Staff membership deletion compensation failed.");
    return NextResponse.json({ error: "Staff account could not be removed." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
