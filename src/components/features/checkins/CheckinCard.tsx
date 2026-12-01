"use client";

import type { Checkin } from "@/types/checkin";
import { Phone, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

interface CheckinCardProps {
  checkin: Checkin;
}

export const CheckinCard = ({ checkin }: CheckinCardProps) => {
  const router = useRouter();

  const getStatusColor = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "completed":
        return "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
      case "pending":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      default:
        return "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
    }
  };

  const lockerNumber = checkin.lockers?.locker_number;

  const handleView = () => {
    router.push(`/admin/checkins/${checkin.id}`);
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all hover:border-zinc-400/30 hover:shadow-lg">

      {/* Glow */}
      <div className="absolute -inset-px -z-10 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

      {/* Top Section */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            {lockerNumber ? "Locker Number" : "Status"}
          </p>

          <h3
            className={`text-3xl font-bold tabular-nums ${
              lockerNumber
                ? "text-foreground"
                : "text-zinc-500 italic text-xl"
            }`}
          >
            {lockerNumber ? `#${lockerNumber}` : "Assigning..."}
          </h3>
        </div>

        <div
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusColor(
            checkin.status
          )}`}
        >
          {checkin.status ?? "unknown"}
        </div>
      </div>

      {/* Contact */}
      <div className="mt-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border">
          <Phone size={18} className="text-zinc-500" />
        </div>

        <div className="flex flex-col">
          <span className="text-xs text-zinc-500 font-medium">
            User Contact
          </span>
          <span className="text-sm font-semibold text-foreground tracking-wide">
            {checkin.phone ?? "N/A"}
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 pt-6 border-t border-border flex justify-between items-center text-xs text-zinc-500">
        <span>
          ID: {checkin.id ? `${checkin.id.slice(0, 8)}...` : "N/A"}
        </span>

        <button
          onClick={handleView}
          className="flex items-center gap-1 text-indigo-500 hover:text-indigo-400 font-medium transition-colors"
        >
          View Details <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};
