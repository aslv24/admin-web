import { supabase } from "@/lib/supabase/client";

// Fetch all payments (from checkins table)
export async function getPayments() {
const { data, error } = await supabase
.from("checkins")
.select("*")
.order("created_at", { ascending: false });

if (error) {
console.error("Error fetching payments:", error);
return [];
}

return data || [];
}

// Filter payments based on period
export function filterPayments(payments: any[], period: string) {
const now = new Date();
const today = now.toLocaleDateString("en-CA");

const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

return payments.filter((payment) => {
if (!payment.created_at) return false;

const created = new Date(payment.created_at);

switch (period) {
  case "today":
    return created.toLocaleDateString("en-CA") === today;
  case "week":
    return created >= weekAgo;
  case "month":
    return created >= monthAgo;
  case "all":
    return true;
  default:
    return true;
}

});
}