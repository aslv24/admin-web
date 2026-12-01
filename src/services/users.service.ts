import { supabase } from "@/lib/supabase/client";
import type { StaffUser, UserRole } from "@/types/user";

export async function fetchUserRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", userId)
    .single();

  if (error || !data?.role) {
    return null;
  }

  return data.role as UserRole;
}

export async function fetchStaffUsers(): Promise<StaffUser[]> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as StaffUser[];
}

export async function updateStaffUser(
  id: string,
  payload: { name: string; role: UserRole }
) {
  const { error } = await supabase
    .from("users")
    .update(payload)
    .eq("id", id);

  if (error) {
    throw error;
  }
}
