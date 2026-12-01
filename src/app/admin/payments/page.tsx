"use client";

import { useEffect, useMemo, useState } from "react";
import { IndianRupee, CreditCard, Clock } from "lucide-react";
import { getPayments, filterPayments } from "@/services/payments.service";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("all");

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // ✅ Fetch with error handling
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await getPayments();
        setPayments(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to fetch payments:", err);
        setPayments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ✅ Safe filtering
  const filtered = useMemo(() => {
    let data = filterPayments?.(payments, period) || [];

    // search filter
    if (search) {
      data = data.filter((item) =>
        String(item?.phone ?? "").includes(search)
      );
    }

    // from date
    if (fromDate) {
      const from = new Date(fromDate);
      data = data.filter(
        (item) => new Date(item.created_at) >= from
      );
    }

    // ✅ FIX: include full "toDate"
    if (toDate) {
      const to = new Date(toDate);
      to.setHours(23, 59, 59, 999);

      data = data.filter(
        (item) => new Date(item.created_at) <= to
      );
    }

    return data;
  }, [payments, period, search, fromDate, toDate]);

  // ✅ Safe calculations
  const totalRevenue = filtered.reduce(
    (sum, item) => sum + Number(item?.amount ?? 0),
    0
  );

  const paidCount = filtered.filter(
    (item) => item?.payment_status === "paid"
  ).length;

  const pendingCount = filtered.filter(
    (item) => item?.payment_status === "pending"
  ).length;

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-emerald-500/20 text-emerald-400";
      case "pending":
        return "bg-amber-500/20 text-amber-400";
      default:
        return "bg-zinc-500/20 text-zinc-400";
    }
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Payments</h1>
          <p className="text-sm text-gray-400">
            Track all payment transactions
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 bg-zinc-900 p-1 rounded-xl w-fit">
          {[
            { key: "all", label: "All" },
            { key: "today", label: "Today" },
            { key: "week", label: "This Week" },
            { key: "month", label: "This Month" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setPeriod(f.key)}
              className={`px-4 py-1.5 rounded-lg text-sm transition ${
                period === f.key
                  ? "bg-zinc-800 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search + Date */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-sm"
        />

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-sm"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-sm"
        />
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 rounded-2xl p-6 shadow flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-400">TOTAL REVENUE</p>
            <h2 className="text-3xl font-bold mt-2">₹{totalRevenue}</h2>
          </div>
          <IndianRupee className="text-gray-400" size={28} />
        </div>

        <div className="bg-zinc-900 rounded-2xl p-6 shadow flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-400">PAID</p>
            <h2 className="text-3xl font-bold text-emerald-400 mt-2">
              {paidCount}
            </h2>
          </div>
          <CreditCard className="text-emerald-400" size={28} />
        </div>

        <div className="bg-zinc-900 rounded-2xl p-6 shadow flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-400">PENDING</p>
            <h2 className="text-3xl font-bold text-amber-400 mt-2">
              {pendingCount}
            </h2>
          </div>
          <Clock className="text-amber-400" size={28} />
        </div>
      </div>

      {/* Chart */}
      <div className="bg-zinc-900 rounded-2xl p-6">
        <p className="text-sm text-gray-400 mb-3">Revenue Overview</p>

        <div className="flex items-end gap-2 h-32">
          {filtered.slice(0, 12).map((item, i) => {
            const amount = Number(item?.amount ?? 0);
            return (
              <div
                key={i}
                className="bg-blue-500 w-6 rounded"
                style={{
                  height: `${Math.max(amount / 10, 5)}px`,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-950 rounded-2xl p-6 shadow">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-zinc-800">
            <tr>
              <th className="py-3">PHONE</th>
              <th>AMOUNT</th>
              <th>METHOD</th>
              <th>STATUS</th>
              <th>TIME</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((item, index) => (
              <tr
                key={item?.id ?? index}
                className="border-b border-zinc-900 hover:bg-zinc-900 transition"
              >
                <td className="py-4">{item?.phone ?? "—"}</td>
                <td>₹{item?.amount ?? 0}</td>
                <td>{item?.payment_method || "—"}</td>
                <td>
                  <span
                    className={`px-3 py-1 rounded-full text-xs ${getPaymentBadge(
                      item?.payment_status
                    )}`}
                  >
                    {item?.payment_status}
                  </span>
                </td>
                <td>
                  {item?.created_at
                    ? new Date(item.created_at).toLocaleString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="text-center text-gray-500 mt-4">
            No payments found
          </p>
        )}
      </div>
    </div>
  );
}