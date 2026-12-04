-- NIGHTLIFE OS foundation: tenant, branch, and staff authorization records.
-- Apply only after confirming this project is the intended empty target database.

do $$
declare
  conflicting_table text;
begin
  select table_name
    into conflicting_table
  from information_schema.tables
  where table_schema = 'public'
    and table_name in (
      'organizations',
      'venues',
      'platform_admins',
      'branch_memberships'
    )
  limit 1;

  if conflicting_table is not null then
    raise exception 'Migration precondition failed: public.% already exists', conflicting_table;
  end if;

  if to_regclass('auth.users') is null then
    raise exception 'Migration precondition failed: auth.users is unavailable';
  end if;
end;
$$;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (length(btrim(name)) > 0),
  slug text not null check (slug = lower(slug) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  constraint venues_organization_slug_key unique (organization_id, slug),
  constraint venues_organization_id_id_key unique (organization_id, id)
);

create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null default 'super_admin' check (role = 'super_admin'),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create table public.branch_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  venue_id uuid not null references public.venues(id) on delete restrict,
  role text not null check (role in ('branch_admin', 'staff')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  constraint branch_memberships_user_id_key unique (user_id),
  constraint branch_memberships_id_user_id_key unique (id, user_id)
);

create index venues_organization_id_idx on public.venues (organization_id);
create index branch_memberships_venue_role_idx on public.branch_memberships (venue_id, role);

create function public.nightlife_is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = (select auth.uid())
      and pa.role = 'super_admin'
  );
$$;

create function public.nightlife_has_branch_role(
  requested_venue_id uuid,
  allowed_roles text[] default array['branch_admin', 'staff']::text[]
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.branch_memberships bm
    where bm.user_id = (select auth.uid())
      and bm.venue_id = requested_venue_id
      and bm.role = any (allowed_roles)
  );
$$;

create function public.nightlife_can_access_organization(requested_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.nightlife_is_platform_admin()
    or exists (
      select 1
      from public.venues v
      join public.branch_memberships bm on bm.venue_id = v.id
      where v.organization_id = requested_organization_id
        and bm.user_id = (select auth.uid())
    );
$$;

create function public.nightlife_set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function public.nightlife_protect_staff_membership_scope()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not public.nightlife_is_platform_admin()
     and (
       old.role <> 'staff'
       or new.role <> 'staff'
       or new.user_id is distinct from old.user_id
       or new.venue_id is distinct from old.venue_id
     ) then
    raise exception 'Branch Admins may only update non-scope fields on Staff memberships';
  end if;
  return new;
end;
$$;

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.nightlife_set_updated_at();

create trigger venues_set_updated_at
before update on public.venues
for each row execute function public.nightlife_set_updated_at();

create trigger branch_memberships_protect_staff_scope
before update on public.branch_memberships
for each row execute function public.nightlife_protect_staff_membership_scope();

alter table public.organizations enable row level security;
alter table public.venues enable row level security;
alter table public.platform_admins enable row level security;
alter table public.branch_memberships enable row level security;

revoke all on public.organizations, public.venues, public.platform_admins, public.branch_memberships from public, anon, authenticated;
grant select, insert, update, delete on public.organizations, public.venues to authenticated;
grant select, insert, update, delete on public.branch_memberships to authenticated;
grant select on public.platform_admins to authenticated;

revoke all on function public.nightlife_is_platform_admin() from public, anon;
revoke all on function public.nightlife_has_branch_role(uuid, text[]) from public, anon;
revoke all on function public.nightlife_can_access_organization(uuid) from public, anon;
revoke all on function public.nightlife_set_updated_at() from public, anon, authenticated;
revoke all on function public.nightlife_protect_staff_membership_scope() from public, anon, authenticated;
grant execute on function public.nightlife_is_platform_admin() to authenticated;
grant execute on function public.nightlife_has_branch_role(uuid, text[]) to authenticated;
grant execute on function public.nightlife_can_access_organization(uuid) to authenticated;

create policy organizations_select_authorized
on public.organizations for select to authenticated
using (public.nightlife_can_access_organization(id));

create policy organizations_super_admin_manage
on public.organizations for all to authenticated
using (public.nightlife_is_platform_admin())
with check (public.nightlife_is_platform_admin());

create policy venues_select_authorized
on public.venues for select to authenticated
using (
  public.nightlife_is_platform_admin()
  or public.nightlife_has_branch_role(id)
);

create policy venues_super_admin_manage
on public.venues for all to authenticated
using (public.nightlife_is_platform_admin())
with check (public.nightlife_is_platform_admin());

create policy platform_admins_select_self
on public.platform_admins for select to authenticated
using (user_id = (select auth.uid()));

create policy branch_memberships_select_authorized
on public.branch_memberships for select to authenticated
using (
  user_id = (select auth.uid())
  or public.nightlife_is_platform_admin()
  or public.nightlife_has_branch_role(venue_id, array['branch_admin']::text[])
);

create policy branch_memberships_super_admin_manage
on public.branch_memberships for all to authenticated
using (public.nightlife_is_platform_admin())
with check (public.nightlife_is_platform_admin());

create policy branch_admin_insert_staff
on public.branch_memberships for insert to authenticated
with check (
  role = 'staff'
  and public.nightlife_has_branch_role(venue_id, array['branch_admin']::text[])
);

create policy branch_admin_update_staff
on public.branch_memberships for update to authenticated
using (
  role = 'staff'
  and public.nightlife_has_branch_role(venue_id, array['branch_admin']::text[])
)
with check (
  role = 'staff'
  and public.nightlife_has_branch_role(venue_id, array['branch_admin']::text[])
);

create policy branch_admin_delete_staff
on public.branch_memberships for delete to authenticated
using (
  role = 'staff'
  and public.nightlife_has_branch_role(venue_id, array['branch_admin']::text[])
);

-- platform_admins intentionally has no authenticated insert/update/delete policy.
-- Provision the initial super_admin through a trusted operator-controlled process.
