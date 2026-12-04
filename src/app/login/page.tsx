"use client";

import { LoginForm } from "@/components/features/auth/LoginForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function LoginPage() {
  return (
    <div className="login-theme relative min-h-screen w-full bg-background flex items-center justify-center overflow-hidden">
      
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 sm:top-8 sm:right-8 z-50">
        <ThemeToggle />
      </div>

      {/* Background Glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-purple-500/10 blur-[120px] animate-pulse delay-700" />
      </div>

      {/* Grid Overlay */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-md px-4">
        <LoginForm />
      </main>

      {/* Footer */}
      <div className="absolute bottom-6 sm:bottom-8 w-full text-center z-10">
        <div className="flex items-center justify-center gap-2 opacity-40 hover:opacity-100 transition-opacity">
          <div className="h-3.5 w-3.5 rounded bg-foreground" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
            Locker Systems v1.0
          </span>
        </div>
      </div>
    </div>
  );
}
