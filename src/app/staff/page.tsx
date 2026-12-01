"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { getCurrentSession, signOut } from "@/services/auth.service";
import { Plus, Search, LogOut } from "lucide-react";

export default function StaffDashboard() {
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const session = await getCurrentSession();

      if (!session) {
        router.replace("/login"); // ✅ better than push
        return;
      }

      setAuthLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await signOut();
    router.replace("/login");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 sm:p-8">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-bold">Staff Portal</h1>
            <p className="text-zinc-500">
              Welcome to the locker management system
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-medium hover:bg-background transition-all disabled:opacity-50"
            >
              <LogOut size={16} />
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        {/* Quick Actions */}
        <div className="grid gap-6 md:grid-cols-2">
          
          {/* New Check-in */}
          <div
            onClick={() => router.push("/staff/checkin")}
            className="rounded-2xl border border-border bg-card/40 p-8 hover:border-emerald-500/30 transition-all group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Plus size={22} className="text-emerald-500" />
            </div>

            <h3 className="text-xl font-bold mb-2">New Check-in</h3>
            <p className="text-sm text-zinc-500">
              Assign a new locker to a customer
            </p>
          </div>

          {/* Check Locker */}
          <div
            onClick={() => router.push("/staff/locker")}
            className="rounded-2xl border border-border bg-card/40 p-8 hover:border-blue-500/30 transition-all group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Search size={22} className="text-blue-500" />
            </div>

            <h3 className="text-xl font-bold mb-2">Check Locker</h3>
            <p className="text-sm text-zinc-500">
              View status of a specific locker
            </p>
          </div>
        </div>

        {/* Coming Soon */}
        <div className="mt-12 rounded-2xl border border-border bg-card/20 p-8 text-center">
          <p className="text-zinc-500 italic">
            More staff tools coming soon...
          </p>
        </div>
      </div>
    </div>
  );
}
