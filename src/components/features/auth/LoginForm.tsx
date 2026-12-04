"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, AlertTriangle, Eye, EyeOff } from "lucide-react";
import {
  getAccessToken,
  signInWithEmailPassword,
  signOut as signOutFromService,
} from "@/services/auth.service";
import { fetchUserRole } from "@/services/users.service";

export const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // ✅ Validation
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required");
      return;
    }

    setLoading(true);
    setError(null);

    // 🔐 Login
    try {
      const {
        data: { user },
        error,
      } = await signInWithEmailPassword(email.trim(), password);

      if (error || !user) {
        setError("Invalid email or password");
        setLoading(false);
        return;
      }

      const token = await getAccessToken();
      if (token) {
        const platformResponse = await fetch("/api/super-admin", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (platformResponse.ok) {
          router.replace("/super-admin");
          return;
        }
      }

      const role = await fetchUserRole(user.id);

      if (role === "branch_admin") {
        router.replace("/admin/dashboard");
      } else if (role === "staff") {
        router.replace("/staff");
      } else {
        setError("Unauthorized role. Contact admin.");
        await signOutFromService();
        setLoading(false);
      }
    } catch {
      setError("Login failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-8 rounded-3xl border border-border bg-card/40 p-10 backdrop-blur-xl shadow-2xl shadow-accent/10">
      
      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Lock size={22} className="text-white" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Login
        </h1>

        <p className="text-zinc-500 text-sm">
          Enter your credentials to manage the locker system
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleLogin} className="space-y-6">
        
        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 flex items-center gap-3">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {/* Inputs */}
        <div className="space-y-4">
          
          {/* Email */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 ml-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@lockersystem.com"
              className="w-full rounded-xl border border-border bg-background/50 px-4 py-3 text-foreground placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <div className="flex justify-between items-center ml-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Password
              </label>

              <button
                type="button"
                className="text-xs font-medium text-accent hover:opacity-80"
              >
                Forgot password?
              </button>
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-background/50 px-4 py-3 pr-12 text-foreground placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all"
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-foreground"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? "Authenticating..." : "Sign In to Dashboard"}
        </button>
      </form>

      {/* Footer */}
      <div className="text-center">
        <p className="text-xs text-zinc-600">
          Secure, encrypted industrial-grade access.
        </p>
      </div>
    </div>
  );
};
