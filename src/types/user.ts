export type UserRole = "admin" | "staff";

export type StaffUser = {
  id: string;
  name: string;
  role: UserRole;
  venue_id: string;
  created_at: string;
};
