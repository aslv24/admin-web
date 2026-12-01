"use client";

import { useState } from "react";
import { useCheckins } from "@/hooks/useCheckins";

export default function CheckinsPage() {
  const { checkins, loading } = useCheckins();
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = checkins
    .filter((c) => filter === "all" || c.status === filter)
    .filter((c) => c.phone.includes(search) || c.claim_token?.includes(search));

  const counts = {
    all: checkins.length,
    active: checkins.filter((c) => c.status === "active").length,
    completed: checkins.filter((c) => c.status === "completed").length,
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active": return "bg-emerald-500/15 text-emerald-500 border-emerald-500/20";
      case "completed": return "bg-zinc-500/15 text-zinc-400 border-zinc-500/20";
      default: return "bg-amber-500/15 text-amber-500 border-amber-500/20";
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "paid": return "bg-emerald-500/15 text-emerald-500";
      case "pending": return "bg-amber-500/15 text-amber-500";
      default: return "bg-zinc-500/15 text-zinc-400";
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Check-ins</h1>
          <p className="text-sm text-zinc-500">View and manage all customer check-ins</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          placeholder="Search by phone or token..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all"
        />
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1">
          {[
            { key: "all", label: "All" },
            { key: "active", label: "Active" },
            { key: "completed", label: "Completed" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                filter === f.key
                  ? "bg-accent/10 text-accent shadow-sm border border-accent/20"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              {f.label} ({counts[f.key as keyof typeof counts] ?? "?"})
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-background/50">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Phone</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Locker</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Payment</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Token</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-background/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">{c.phone}</td>
                  <td className="px-4 py-3">
                    {c.lockers?.locker_number ? (
                      <span className="rounded-lg bg-accent/10 px-2 py-1 text-xs font-bold text-accent">
                        #{c.lockers.locker_number}
                      </span>
                    ) : (
                      <span className="text-zinc-500 italic text-xs">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusBadge(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentBadge(c.payment_status)}`}>
                      {c.payment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-foreground font-medium">₹{c.amount}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{c.claim_token}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {new Date(c.created_at).toLocaleString("en-IN", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="flex h-40 items-center justify-center">
            <p className="text-zinc-500">No check-ins found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
