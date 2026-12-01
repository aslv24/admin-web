"use client";

import { useMemo } from "react";
import { Download, ClipboardList, IndianRupee, BarChart3 } from "lucide-react";
import { useCheckins } from "@/hooks/useCheckins";
import { useLockers } from "@/hooks/useLockers";
import type { Checkin } from "@/types/checkin";

export default function ReportsPage() {
  const { checkins, loading: checkinsLoading } = useCheckins();
  const { lockers, loading: lockersLoading } = useLockers();

  const loading = checkinsLoading || lockersLoading;
  const today = new Date().toISOString().split("T")[0];

  const { todayCheckins, weekCheckins, monthCheckins } = useMemo(() => {
    const now = new Date();
    const todayDate = now.toISOString().split("T")[0];
    const weekAgoDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgoDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const todayArr: Checkin[] = [];
    const weekArr: Checkin[] = [];
    const monthArr: Checkin[] = [];

    checkins.forEach((checkin) => {
      if (!checkin.created_at) return;

      const created = new Date(checkin.created_at);
      if (created.toISOString().split("T")[0] === todayDate) {
        todayArr.push(checkin);
      }
      if (created >= weekAgoDate) {
        weekArr.push(checkin);
      }
      if (created >= monthAgoDate) {
        monthArr.push(checkin);
      }
    });

    return {
      todayCheckins: todayArr,
      weekCheckins: weekArr,
      monthCheckins: monthArr,
    };
  }, [checkins]);

  const dailyRevenue = todayCheckins.reduce((sum, checkin) => sum + (checkin.amount ?? 0), 0);
  const weeklyRevenue = weekCheckins.reduce((sum, checkin) => sum + (checkin.amount ?? 0), 0);
  const monthlyRevenue = monthCheckins.reduce((sum, checkin) => sum + (checkin.amount ?? 0), 0);

  const totalLockers = lockers.length;
  const occupiedLockers = lockers.filter((locker) => locker.status === "occupied").length;
  const usagePercent = totalLockers > 0 ? Math.round((occupiedLockers / totalLockers) * 100) : 0;

  const peakHour = useMemo(() => {
    const hourCounts: Record<number, number> = {};

    checkins.forEach((checkin) => {
      if (!checkin.created_at) return;
      const hour = new Date(checkin.created_at).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    const sorted = Object.entries(hourCounts).sort(([, a], [, b]) => b - a);
    return sorted.length ? sorted[0] : null;
  }, [checkins]);

  const exportCSV = () => {
    const headers = ["Phone", "Locker", "Status", "Payment", "Amount", "Token", "Time"];
    const rows = checkins.map((checkin) => [
      checkin.phone,
      checkin.lockers?.locker_number ?? "",
      checkin.status,
      checkin.payment_status,
      checkin.amount ?? 0,
      checkin.claim_token,
      checkin.created_at,
    ]);

    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `locker-report-${today}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reports</h1>
          <p className="text-sm text-zinc-500">Analytics and data export</p>
        </div>

        <button
          onClick={exportCSV}
          className="flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground mb-4">
          <ClipboardList size={18} /> Check-in Summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Today", value: todayCheckins.length },
            { label: "This Week", value: weekCheckins.length },
            { label: "This Month", value: monthCheckins.length },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-border bg-card p-6">
              <p className="text-xs uppercase text-zinc-500">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{item.value}</p>
              <p className="text-xs text-zinc-500 mt-1">check-ins</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground mb-4">
          <IndianRupee size={18} /> Revenue Summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Daily", value: dailyRevenue },
            { label: "Weekly", value: weeklyRevenue },
            { label: "Monthly", value: monthlyRevenue },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-border bg-card p-6">
              <p className="text-xs uppercase text-zinc-500">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-emerald-500">
                Rs. {item.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground mb-4">
          <BarChart3 size={18} /> Analytics
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="text-xs uppercase text-zinc-500">Peak Hour</p>
            <p className="mt-2 text-3xl font-bold text-accent">
              {peakHour ? `${peakHour[0]}:00` : "N/A"}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {peakHour ? `${peakHour[1]} check-ins` : "No data"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="text-xs uppercase text-zinc-500">Locker Usage</p>
            <div className="mt-2 flex items-end gap-3">
              <p className="text-3xl font-bold text-foreground">{usagePercent}%</p>
              <p className="text-xs text-zinc-500 mb-1">
                {occupiedLockers}/{totalLockers} occupied
              </p>
            </div>

            <div className="mt-3 h-2 rounded-full bg-background overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-500"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
