"use client";

import { useCheckins } from "@/hooks/useCheckins";
import { useLockers } from "@/hooks/useLockers";
import {
  ArrowDownCircle,
  Activity,
  CheckCircle,
  Unlock,
  Lock,
  IndianRupee,
  Circle,
  AlertTriangle,
  Info,
  ArrowRight,
  ArrowLeft,
  type LucideIcon,
} from "lucide-react";

type KPI = {
  label: string;
  value: number | string;
  Icon: LucideIcon;
  color: string;
};

export default function AdminDashboard() {
  const { checkins, loading: checkinsLoading } = useCheckins();
  const { lockers, loading: lockersLoading } = useLockers();

  const today = new Date().toISOString().split("T")[0];

  const todayCheckins = checkins.filter((c) =>
    c.created_at?.startsWith(today)
  );
  const activeCheckins = checkins.filter((c) => c.status === "active");
  const completedToday = todayCheckins.filter(
    (c) => c.status === "completed"
  );

  const availableLockers = lockers.filter((l) => l.status === "available");
  const occupiedLockers = lockers.filter((l) => l.status === "occupied");

  const revenueToday = todayCheckins.reduce(
    (sum, c) => sum + (c.amount || 0),
    0
  );

  const kpis: KPI[] = [
    {
      label: "Check-ins Today",
      value: todayCheckins.length,
      Icon: ArrowDownCircle,
      color: "from-blue-500 to-cyan-500",
    },
    {
      label: "Active Now",
      value: activeCheckins.length,
      Icon: Activity,
      color: "from-emerald-500 to-green-500",
    },
    {
      label: "Completed Today",
      value: completedToday.length,
      Icon: CheckCircle,
      color: "from-purple-500 to-violet-500",
    },
    {
      label: "Available Lockers",
      value: availableLockers.length,
      Icon: Unlock,
      color: "from-sky-500 to-blue-500",
    },
    {
      label: "Occupied Lockers",
      value: occupiedLockers.length,
      Icon: Lock,
      color: "from-rose-500 to-red-500",
    },
    {
      label: "Revenue Today",
      value: `₹${revenueToday}`,
      Icon: IndianRupee,
      color: "from-amber-500 to-yellow-500",
    },
  ];

  const getLockerColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-emerald-500/10 border-emerald-500/20";
      case "occupied":
        return "bg-rose-500/10 border-rose-500/20";
      case "maintenance":
        return "bg-amber-500/10 border-amber-500/20";
      default:
        return "bg-zinc-500/10 border-zinc-500/20";
    }
  };

  const getLockerDot = (status: string) => {
    switch (status) {
      case "available":
        return "text-emerald-500";
      case "occupied":
        return "text-red-500";
      case "maintenance":
        return "text-amber-500";
      default:
        return "text-zinc-400";
    }
  };

  const recentActivity = checkins.slice(0, 8).map((c) => {
    const time = new Date(c.created_at).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const lockerNum = c.lockers?.locker_number;

    if (c.status === "active") {
      return {
        text: `Locker ${lockerNum ?? "?"} assigned → ${c.phone}`,
        time,
        type: "assign",
      };
    }

    if (c.status === "completed") {
      return {
        text: `Locker ${lockerNum ?? "?"} released`,
        time,
        type: "release",
      };
    }

    return {
      text: `Check-in ${c.claim_token} — ${c.status}`,
      time,
      type: "info",
    };
  });

  const loading = checkinsLoading || lockersLoading;

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <KPICard key={kpi.label} {...kpi} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LOCKER GRID */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
          <div className="flex justify-between mb-4">
            <h3 className="text-lg font-bold">Locker Grid</h3>
            <div className="flex gap-4 text-xs text-zinc-500">
              <Legend color="emerald-500" label="Available" />
              <Legend color="red-500" label="Occupied" />
              <Legend color="amber-500" label="Maintenance" />
            </div>
          </div>

          <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-12 gap-2">
            {lockers.slice(0, 60).map((locker) => (
              <div
                key={locker.id}
                className={`rounded-xl border p-2 text-xs flex flex-col items-center ${getLockerColor(
                  locker.status
                )}`}
              >
                <Circle size={10} className={getLockerDot(locker.status)} />
                <span className="mt-1 font-bold">
                  {locker.locker_number}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ACTIVITY */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="text-lg font-bold mb-4">Live Activity</h3>

          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-zinc-500 italic">
                No recent activity
              </p>
            ) : (
              recentActivity.map((a, i) => (
                <ActivityItem key={i} {...a} />
              ))
            )}
          </div>

          {/* Alerts */}
          <div className="mt-6 space-y-2">
            <h4 className="text-xs font-semibold text-zinc-500 uppercase">
              Alerts
            </h4>

            {availableLockers.length === 0 && (
              <AlertBox color="red" text="No lockers available!" />
            )}

            {checkins.filter((c) => c.payment_status === "pending").length >
              0 && (
              <AlertBox
                color="amber"
                text="Pending payments exist"
              />
            )}

            {availableLockers.length > 0 &&
              checkins.filter((c) => c.payment_status === "pending")
                .length === 0 && (
                <AlertBox color="green" text="All systems operational" />
              )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= COMPONENTS ================= */

function KPICard({ label, value, Icon, color }: KPI) {
  return (
    <div className="relative rounded-2xl border border-border bg-card p-5">
      <div
        className={`absolute top-0 right-0 h-24 w-24 bg-gradient-to-br ${color} opacity-10 rounded-full`}
      />
      <p className="text-xs text-zinc-500 uppercase">{label}</p>
      <div className="flex justify-between mt-2">
        <p className="text-2xl font-bold">{value}</p>
        <Icon size={22} className="text-zinc-400" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1">
      <Circle size={10} className={`text-${color}`} />
      {label}
    </div>
  );
}

function ActivityItem({
  text,
  time,
  type,
}: {
  text: string;
  time: string;
  type: string;
}) {
  return (
    <div className="flex gap-3 p-3 border rounded-xl bg-background">
      {type === "assign" && (
        <ArrowRight className="text-emerald-500" size={16} />
      )}
      {type === "release" && (
        <ArrowLeft className="text-red-500" size={16} />
      )}
      {type === "info" && (
        <Info className="text-zinc-400" size={16} />
      )}

      <div>
        <p className="text-sm">{text}</p>
        <p className="text-xs text-zinc-500">{time}</p>
      </div>
    </div>
  );
}

function AlertBox({ color, text }: { color: string; text: string }) {
  return (
    <div className={`p-3 rounded-lg text-xs border bg-${color}-500/10 border-${color}-500/20 text-${color}-400 flex gap-2`}>
      <AlertTriangle size={14} />
      {text}
    </div>
  );
}
