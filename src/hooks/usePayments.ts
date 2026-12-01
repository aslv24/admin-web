import { useEffect, useState } from "react";
import { getPayments } from "@/services/payments.service";

type Payment = {
  id: string;
  phone: string;
  amount: number;
  payment_status: "paid" | "pending";
  payment_method?: string;
  created_at: string;
};

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const data = await getPayments();
      setPayments(data);
    } catch (err) {
      setError("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return {
    payments,
    loading,
    error,
    refetch: fetchPayments,
  };
}