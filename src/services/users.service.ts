import { supabase } from "@/lib/supabase/client";
import { getAccessToken } from "@/services/auth.service";
import type { StaffUser, UserRole } from "@/types/user";

export async function fetchUserRole(userId: string): Promise<UserRole | null> {
  const [platformAdminResult, membershipResult] = await Promise.all([
    supabase
      .from("platform_admins")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("branch_memberships")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (platformAdminResult.error || membershipResult.error) return null;
  if (platformAdminResult.data?.role === "super_admin") return "super_admin";

  const role = membershipResult.data?.role;
  return role === "branch_admin" || role === "staff" ? role : null;
}

export async function fetchStaffUsers(): Promise<StaffUser[]> {
  const { staff } = await staffRequest<{ staff: StaffUser[] }>("GET");
  return staff;
}

export async function fetchStaffManagement() {
  return staffRequest<{ staff: StaffUser[]; invitations: StaffInvitation[] }>("GET");
}

export async function updateStaffUser(id: string, payload: { name: string }) {
  return staffRequest("PATCH", { id, name: payload.name });
}

export type StaffInvitation = {
  id: string;
  name: string;
  email: string;
  venue_id: string;
  created_at: string;
  expires_at: string;
};

export async function fetchStaffInvitations() {
  const { invitations } = await staffRequest<{ invitations: StaffInvitation[] }>("GET");
  return invitations;
}

export async function createStaffInvitation(payload: { name: string; email: string }) {
  return staffRequest<{ invitation: StaffInvitation; invitePath: string }>("POST", payload);
}

export async function revokeStaffInvitation(id: string) {
  const token = await getAccessToken();
  const response = await fetch(`/api/staff/invitations/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token ?? ""}` },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Invitation could not be revoked.");
  return body;
}

export async function deleteStaffUser(id: string) {
  return staffRequest("DELETE", { id });
}

async function staffRequest<T = Record<string, unknown>>(method: string, payload?: Record<string, unknown>): Promise<T> {
  const token = await getAccessToken();
  const response = await fetch("/api/staff", {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token ?? ""}`,
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Staff request could not be completed.");
  return body as T;
}
