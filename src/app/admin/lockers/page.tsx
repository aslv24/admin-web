"use client";

import { useState } from "react";
import { useLockers } from "@/hooks/useLockers";

export default function LockersPage() {
  const { lockers, loading } = useLockers();
  const [filter, setFilter] = useState<string>("all");

  const filtered = filter === "all" ? lockers : lockers.filter((l) => l.status === filter);

  const counts = {
    all: lockers.length,
    available: lockers.filter((l) => l.status === "available").length,
    occupied: lockers.filter((l) => l.status === "occupied").length,
    maintenance: lockers.filter((l) => l.status === "maintenance").length,
  };

  const getLockerColor = (status: string) => {
    switch (status) {
      case "available": return "bg-emerald-500/15 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/25";
      case "occupied": return "bg-rose-500/15 border-rose-500/30 text-rose-500 hover:bg-rose-500/25";
      case "maintenance": return "bg-amber-500/15 border-amber-500/30 text-amber-500 hover:bg-amber-500/25";
      default: return "bg-zinc-500/15 border-zinc-500/30 text-zinc-500";
    }
  };

  const getLockerEmoji = (status: string) => {
    switch (status) {
      case "available": return "🟢";
      case "occupied": return "🔴";
      case "maintenance": return "🟡";
      default: return "⚪";
    }
  };

  const filters = [
    { key: "all", label: "All", color: "text-foreground" },
    { key: "available", label: "Available", color: "text-emerald-500" },
    { key: "occupied", label: "Occupied", color: "text-rose-500" },
    { key: "maintenance", label: "Maintenance", color: "text-amber-500" },
  ];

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
          <h1 className="text-2xl font-bold text-foreground">Lockers</h1>
          <p className="text-sm text-zinc-500">Manage and monitor all locker units in real-time</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                filter === f.key
                  ? "bg-accent/10 text-accent shadow-sm border border-accent/20"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              {f.label} ({counts[f.key as keyof typeof counts]})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 xl:grid-cols-14 gap-3">
        {filtered.map((locker) => (
          <button
            key={locker.id}
            title={`Locker #${locker.locker_number} — ${locker.status}`}
            className={`group relative flex flex-col items-center justify-center rounded-2xl border p-3 text-xs font-bold transition-all cursor-pointer ${getLockerColor(locker.status)}`}
          >
            <span className="text-xl">{getLockerEmoji(locker.status)}</span>
            <span className="mt-1 text-sm font-bold">{locker.locker_number}</span>
            <span className="mt-0.5 text-[10px] capitalize opacity-70">{locker.status}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-border">
          <p className="text-zinc-500">No lockers match this filter.</p>
        </div>
      )}
    </div>
  );
}
