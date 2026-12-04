"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight, GitBranch, LayoutDashboard, LogOut, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOut } from "@/services/auth.service";

type Crumb = { label: string; href?: string };

export function SuperAdminShell({
  children,
  breadcrumbs,
}: {
  children: ReactNode;
  breadcrumbs: Crumb[];
}) {
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  const linkStyle = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-zinc-400 transition hover:bg-white/[0.04] hover:text-white";

  return (
    <main className="super-admin-theme min-h-screen bg-[#0b0a10] text-foreground selection:bg-violet-500/30">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#0e0d14] px-5 py-6 lg:flex">
          <Link href="/super-admin" className="flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-950/50"><Sparkles size={19} /></span>
            <span><span className="block text-sm font-bold tracking-[0.16em]">NIGHTLIFE</span><span className="block text-[10px] font-medium tracking-[0.28em] text-violet-300">OPERATING SYSTEM</span></span>
          </Link>
          <p className="mb-3 mt-12 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">Workspace</p>
          <nav className="space-y-1 text-sm">
            <Link href="/super-admin" className={linkStyle}><LayoutDashboard size={17} /> Overview</Link>
            <Link href="/super-admin/venue-groups" className={linkStyle}><Building2 size={17} /> Venue Groups</Link>
            <Link href="/super-admin/venues" className={linkStyle}><GitBranch size={17} /> Venues</Link>
          </nav>
          <div className="mt-auto rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-300"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.5)]" /> Platform workspace</div>
            <p className="mt-2 text-[11px] leading-5 text-zinc-600">Manage venue groups and their clubs, bars, pubs, and lounges.</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#0b0a10]/90 backdrop-blur-xl">
            <div className="flex h-[68px] items-center justify-between px-4 sm:px-7 lg:px-9">
              <div className="flex items-center gap-3 lg:hidden"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-white"><Sparkles size={17} /></span><span className="text-xs font-bold tracking-[0.14em]">NIGHTLIFE OS</span></div>
              <div className="hidden items-center gap-2 text-xs text-zinc-500 lg:flex">
                <Link href="/super-admin" className="hover:text-zinc-200">Platform</Link>
                {breadcrumbs.map((crumb, index) => <span key={`${crumb.label}-${index}`} className="flex items-center gap-2"><ChevronRight size={13} />{crumb.href && index !== breadcrumbs.length - 1 ? <Link className="hover:text-zinc-200" href={crumb.href}>{crumb.label}</Link> : <span className="text-zinc-200">{crumb.label}</span>}</span>)}
              </div>
              <div className="flex items-center gap-2 sm:gap-3"><ThemeToggle /><button onClick={() => void handleSignOut()} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.05] hover:text-white"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button></div>
            </div>
            <nav aria-label="Super Admin navigation" className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden">
              <Link href="/super-admin" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300"><LayoutDashboard size={14} />Overview</Link>
              <Link href="/super-admin/venue-groups" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300"><Building2 size={14} />Venue Groups</Link>
              <Link href="/super-admin/venues" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300"><GitBranch size={14} />Venues</Link>
            </nav>
          </header>
          <div className="space-y-7 px-4 py-6 sm:px-7 sm:py-8 lg:px-9 lg:py-9">{children}</div>
        </div>
      </div>
    </main>
  );
}
