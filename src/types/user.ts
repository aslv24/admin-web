export type UserRole = "super_admin" | "branch_admin" | "staff";

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: "staff";
  venue_id: string;
  created_at: string;
};
