"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Building2, CalendarDays, GitBranch, MapPin, RefreshCw, Users } from "lucide-react";
import { SuperAdminShell } from "@/components/super-admin/SuperAdminShell";
import { fetchSuperAdminJson, SuperAdminRequestError } from "@/lib/super-admin-client";

type VenueGroup = { id: string; name: string; slug: string; created_at: string };
type Venue = { id: string; organization_id: string; name: string; slug: string; created_at: string };
type DashboardData = { organizations: VenueGroup[]; branches: Venue[]; membershipCount: number };
type VenueGroupDetails = { group: VenueGroup; venues: Venue[] };
type VenueDetails = { venue: Venue; group: Pick<VenueGroup, "id" | "name" | "slug">; membershipCount: number };

function useSuperAdminResource<T>(path: string) {
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchSuperAdminJson<T>(path));
    } catch (loadError) {
      if (loadError instanceof SuperAdminRequestError && loadError.status === 401) {
        router.replace("/login");
        return;
      }
      setError(loadError instanceof Error ? loadError.message : "Data could not be loaded.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [path, router]);

  useEffect(() => { void load(); }, [load]);
  return { data, loading, error, reload: load };
}

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-300"><span className="h-1.5 w-1.5 rounded-full bg-violet-400" />{eyebrow}</div><h1 className="text-2xl font-semibold tracking-tight sm:text-[30px]">{title}</h1><p className="mt-1.5 text-sm text-zinc-500">{description}</p></div>
      {action}
    </section>
  );
}

function RefreshButton({ onClick, label = "Refresh data" }: { onClick: () => void; label?: string }) {
  return <button onClick={onClick} className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.025] px-3.5 text-xs font-medium text-zinc-300 transition hover:border-violet-400/30 hover:bg-violet-500/5 hover:text-white sm:self-auto"><RefreshCw size={14} />{label}</button>;
}

function LoadingState({ label }: { label: string }) {
  return <div aria-busy="true" aria-label={label} className="space-y-3"><div className="h-24 animate-pulse rounded-2xl border border-white/[0.08] bg-[#12111a]" /><div className="h-24 animate-pulse rounded-2xl border border-white/[0.08] bg-[#12111a]" /><p className="sr-only">{label}</p></div>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <section role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6"><h2 className="text-sm font-semibold text-red-200">Could not load this page</h2><p className="mt-2 text-sm text-red-200/70">{message}</p><button onClick={onRetry} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-red-300/20 px-3 text-xs font-medium text-red-100 hover:bg-red-500/10"><RefreshCw size={13} />Try again</button></section>;
}

function EmptyState({ title, detail, icon: Icon = Building2 }: { title: string; detail: string; icon?: typeof Building2 }) {
  return <section className="rounded-2xl border border-dashed border-white/10 bg-[#12111a]/50 px-5 py-12 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300"><Icon size={19} /></span><h2 className="mt-4 text-sm font-medium">{title}</h2><p className="mt-1 text-xs text-zinc-500">{detail}</p></section>;
}

const itemLink = "group flex min-w-0 items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#12111a] p-4 transition hover:border-violet-400/30 hover:bg-violet-500/[0.035] sm:p-5";

export function VenueGroupDirectoryPage() {
  const { data, loading, error, reload } = useSuperAdminResource<DashboardData>("/api/super-admin");
  const venueCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const venue of data?.branches ?? []) counts.set(venue.organization_id, (counts.get(venue.organization_id) ?? 0) + 1);
    return counts;
  }, [data]);

  return <SuperAdminShell breadcrumbs={[{ label: "Venue Groups" }]}>
    <PageHeading eyebrow="Super Admin" title="Venue Groups" description="Browse every venue group and open its venues." action={<RefreshButton onClick={() => void reload()} />} />
    {loading ? <LoadingState label="Loading venue groups" /> : error ? <ErrorState message={error} onRetry={() => void reload()} /> : !data?.organizations.length ? <EmptyState title="No venue groups yet" detail="Create a venue group from the platform overview." /> : (
      <section aria-label="Venue groups" className="space-y-3">{data.organizations.map((group) => <Link key={group.id} href={`/super-admin/venue-groups/${encodeURIComponent(group.id)}`} className={itemLink}>
        <span className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/10 bg-violet-500/[0.08] text-violet-300"><Building2 size={17} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{group.name}</span><span className="mt-1 block truncate font-mono text-[11px] text-zinc-500">/{group.slug}</span></span></span>
        <span className="flex shrink-0 items-center gap-3"><span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10px] text-zinc-400"><GitBranch size={12} className="text-violet-300" />{venueCounts.get(group.id) ?? 0} venues</span><ArrowUpRight size={16} className="text-zinc-600 transition group-hover:text-violet-200" /></span>
      </Link>)}</section>
    )}
  </SuperAdminShell>;
}

export function VenueDirectoryPage() {
  const { data, loading, error, reload } = useSuperAdminResource<DashboardData>("/api/super-admin");
  const groupNames = useMemo(() => new Map((data?.organizations ?? []).map((group) => [group.id, group.name])), [data]);

  return <SuperAdminShell breadcrumbs={[{ label: "Venues" }]}>
    <PageHeading eyebrow="Super Admin" title="Venues" description="Browse every venue and its parent venue group." action={<RefreshButton onClick={() => void reload()} />} />
    {loading ? <LoadingState label="Loading venues" /> : error ? <ErrorState message={error} onRetry={() => void reload()} /> : !data?.branches.length ? <EmptyState title="No venues yet" detail="Create a venue from the platform overview." icon={GitBranch} /> : (
      <section aria-label="Venues" className="space-y-3">{data.branches.map((venue) => <Link key={venue.id} href={`/super-admin/venues/${encodeURIComponent(venue.id)}`} className={itemLink}>
        <span className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/10 bg-indigo-500/[0.08] text-indigo-300"><MapPin size={17} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{venue.name}</span><span className="mt-1 block truncate font-mono text-[11px] text-zinc-500">/{venue.slug}</span><span className="mt-1 block truncate text-[11px] text-zinc-500">Group: {groupNames.get(venue.organization_id) ?? "Unavailable"}</span></span></span>
        <ArrowUpRight size={16} className="shrink-0 text-zinc-600 transition group-hover:text-violet-200" />
      </Link>)}</section>
    )}
  </SuperAdminShell>;
}

export function VenueGroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data, loading, error, reload } = useSuperAdminResource<VenueGroupDetails>(`/api/super-admin/venue-groups/${encodeURIComponent(groupId)}`);

  return <SuperAdminShell breadcrumbs={[{ label: "Venue Groups", href: "/super-admin/venue-groups" }, { label: data?.group.name ?? "Group details" }]}>
    <PageHeading eyebrow="Venue Group" title={data?.group.name ?? "Venue group details"} description="Group identity and associated venues." action={<RefreshButton onClick={() => void reload()} />} />
    {loading ? <LoadingState label="Loading venue group" /> : error ? <ErrorState message={error} onRetry={() => void reload()} /> : data && <>
      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5"><p className="text-xs text-zinc-500">Venue group name</p><p className="mt-2 break-words text-sm font-semibold">{data.group.name}</p></article>
        <article className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5"><p className="text-xs text-zinc-500">Slug</p><p className="mt-2 break-all font-mono text-sm text-violet-200">/{data.group.slug}</p></article>
      </section>
      <section className="space-y-3"><div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-semibold">Associated venues</h2><p className="mt-1 text-xs text-zinc-500">Open a venue to see its parent group and memberships.</p></div><Link href="/super-admin/venues" className="text-xs text-violet-300 hover:text-violet-200">All venues</Link></div>
        {!data.venues.length ? <EmptyState title="No venues in this group" detail="Venues added to this group will appear here." icon={GitBranch} /> : data.venues.map((venue) => <Link key={venue.id} href={`/super-admin/venues/${encodeURIComponent(venue.id)}`} className={itemLink}><span className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/10 bg-indigo-500/[0.08] text-indigo-300"><MapPin size={17} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{venue.name}</span><span className="mt-1 block truncate font-mono text-[11px] text-zinc-500">/{venue.slug}</span></span></span><ArrowUpRight size={16} className="shrink-0 text-zinc-600 transition group-hover:text-violet-200" /></Link>)}
      </section>
      <Link href="/super-admin/venue-groups" className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white"><ArrowLeft size={14} />Back to venue groups</Link>
    </>}
  </SuperAdminShell>;
}

export function VenueDetailPage() {
  const { venueId } = useParams<{ venueId: string }>();
  const { data, loading, error, reload } = useSuperAdminResource<VenueDetails>(`/api/super-admin/venues/${encodeURIComponent(venueId)}`);

  return <SuperAdminShell breadcrumbs={[{ label: "Venues", href: "/super-admin/venues" }, { label: data?.venue.name ?? "Venue details" }]}>
    <PageHeading eyebrow="Venue" title={data?.venue.name ?? "Venue details"} description="Venue identity, parent group, and membership summary." action={<RefreshButton onClick={() => void reload()} />} />
    {loading ? <LoadingState label="Loading venue" /> : error ? <ErrorState message={error} onRetry={() => void reload()} /> : data && <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5"><p className="text-xs text-zinc-500">Venue name</p><p className="mt-2 break-words text-sm font-semibold">{data.venue.name}</p></article>
        <article className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5"><p className="text-xs text-zinc-500">Slug</p><p className="mt-2 break-all font-mono text-sm text-violet-200">/{data.venue.slug}</p></article>
        <article className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5"><p className="flex items-center gap-2 text-xs text-zinc-500"><Users size={14} />Staff & membership count</p><p className="mt-2 text-2xl font-semibold tabular-nums">{data.membershipCount}</p><p className="mt-1 text-[11px] text-zinc-600">Branch Admin and Staff assignments</p></article>
      </section>
      <section className="rounded-2xl border border-white/[0.08] bg-[#12111a] p-5 sm:p-6"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/10 bg-violet-500/[0.08] text-violet-300"><Building2 size={17} /></span><div className="min-w-0 flex-1"><p className="text-xs text-zinc-500">Parent venue group</p><Link href={`/super-admin/venue-groups/${encodeURIComponent(data.group.id)}`} className="mt-1 inline-flex max-w-full items-center gap-2 text-sm font-semibold hover:text-violet-200"><span className="truncate">{data.group.name}</span><ArrowUpRight size={14} className="shrink-0" /></Link><p className="mt-1 break-all font-mono text-[11px] text-zinc-500">/{data.group.slug}</p></div></div></section>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#12111a] px-5 py-4"><span className="inline-flex items-center gap-2 text-xs text-zinc-500"><CalendarDays size={14} />Created {new Date(data.venue.created_at).toLocaleDateString()}</span><Link href="/super-admin/venues" className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white"><ArrowLeft size={14} />Back to venues</Link></section>
    </>}
  </SuperAdminShell>;
}
