-- Additive NIGHTLIFE OS profiles and Staff invitation storage.
-- Prepare/review only; do not apply without an explicitly authorized migration window.

do $$
begin
  if to_regclass('public.venues') is null then
    raise exception 'Staff invitation migration requires public.venues';
  end if;

  if to_regclass('auth.users') is null then
    raise exception 'Staff invitation migration requires auth.users';
  end if;

  if to_regclass('public.branch_memberships') is null then
    raise exception 'Staff invitation migration requires public.branch_memberships';
  end if;

  if to_regclass('public.platform_admins') is null then
    raise exception 'Staff invitation migration requires public.platform_admins';
  end if;
end;
$$;

-- Application profile data is separate from role and venue authorization.
-- Those remain authoritative in platform_admins and branch_memberships.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) > 0),
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'id' and data_type = 'uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'display_name' and data_type = 'text'
      and is_nullable = 'NO'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'created_at' and data_type = 'timestamp with time zone'
      and is_nullable = 'NO' and column_default = 'now()'
  ) then
    raise exception 'Existing public.profiles columns, nullability, or created_at default are incompatible; preserve it and review before applying';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name in ('role', 'venue_id')
  ) then
    raise exception 'Existing public.profiles contains authorization fields; manual review is required';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name not in ('id', 'display_name', 'created_at')
  ) then
    raise exception 'Existing public.profiles has an unreviewed schema; preserve it and review before applying';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute a
      on a.attrelid = c.conrelid and a.attname = 'id' and not a.attisdropped
    where c.conrelid = 'public.profiles'::regclass
      and c.contype = 'p'
      and c.conkey = array[a.attnum]::smallint[]
  ) then
    raise exception 'public.profiles must have id as its primary key';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute local_id
      on local_id.attrelid = c.conrelid and local_id.attname = 'id' and not local_id.attisdropped
    join pg_catalog.pg_attribute auth_id
      on auth_id.attrelid = c.confrelid and auth_id.attname = 'id' and not auth_id.attisdropped
    where c.conrelid = 'public.profiles'::regclass
      and c.confrelid = 'auth.users'::regclass
      and c.contype = 'f'
      and c.conkey = array[local_id.attnum]::smallint[]
      and c.confkey = array[auth_id.attnum]::smallint[]
      and c.confdeltype = 'c'
  ) then
    raise exception 'public.profiles.id must reference auth.users.id with ON DELETE CASCADE';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint c
    where c.conrelid = 'public.profiles'::regclass
      and c.contype = 'c'
      and c.convalidated
      and pg_catalog.regexp_replace(
        pg_catalog.lower(pg_catalog.pg_get_expr(c.conbin, c.conrelid)),
        '[[:space:]()]', '', 'g'
      ) like '%lengthbtrimdisplay_name>0%'
  ) then
    raise exception 'public.profiles must enforce a nonempty display_name';
  end if;
end;
$$;

-- Preserve existing profiles. UNION removes duplicate Auth IDs when one user
-- appears as both a platform admin and a branch member; display metadata is
-- used only as a fallback value, never as authorization data.
insert into public.profiles (id, display_name)
select
  au.id,
  coalesce(
    nullif(btrim(au.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(au.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(au.email, ''), '@', 1), ''),
    'NIGHTLIFE OS user'
  )
from (
  select user_id from public.platform_admins
  union
  select user_id from public.branch_memberships
) assigned_users
join auth.users au on au.id = assigned_users.user_id
on conflict (id) do nothing;

create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(btrim(email)) > 3),
  name text not null check (length(btrim(name)) > 0),
  role text not null default 'staff' check (role = 'staff'),
  venue_id uuid not null references public.venues(id) on delete restrict,
  token_hash text not null unique check (length(token_hash) = 64),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_user_id uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  constraint staff_invitations_valid_expiry check (expires_at > created_at),
  constraint staff_invitations_max_48_hour_lifetime check (expires_at <= created_at + interval '48 hours'),
  constraint staff_invitations_one_terminal_state check (accepted_at is null or revoked_at is null)
);

create index staff_invitations_venue_pending_idx
  on public.staff_invitations (venue_id, expires_at)
  where accepted_at is null and revoked_at is null;

alter table public.staff_invitations enable row level security;
alter table public.profiles enable row level security;
revoke all privileges on public.staff_invitations from public, anon, authenticated, service_role;
revoke all privileges on public.profiles from public, anon, authenticated, service_role;
revoke all privileges (id, name, email, role, venue_id, token_hash, created_by, created_at, expires_at, accepted_at, accepted_user_id, revoked_at)
  on table public.staff_invitations from public, anon, authenticated, service_role;
revoke all privileges (id, display_name, created_at)
  on table public.profiles from public, anon, authenticated, service_role;

-- Staff API reads invitation list/status/token filters, creates invitations,
-- and changes only revoked_at. Acceptance writes are performed by the
-- SECURITY DEFINER RPC, not by direct PostgREST table privileges.
grant select (id, name, email, venue_id, token_hash, created_at, expires_at, accepted_at, revoked_at)
  on table public.staff_invitations to service_role;
grant insert (name, email, role, venue_id, token_hash, created_by, created_at, expires_at)
  on table public.staff_invitations to service_role;
grant update (revoked_at)
  on table public.staff_invitations to service_role;

-- Staff API reads names and updates only display_name. Profile creation is
-- performed by the acceptance RPC; auth deletion cascades the profile row.
grant select (id, display_name, created_at) on table public.profiles to service_role;
grant update (display_name) on table public.profiles to service_role;

comment on table public.staff_invitations is
  'Stores SHA-256 hashes of one-time Staff invitation tokens; access is through server-authorized routes only.';

-- Completes account/profile/membership/invitation state in one transaction.
-- The API calls this only after Supabase Auth verifies the caller and the
-- invited email. The function repeats the email match against auth.users and
-- is executable only by the server service role.
create function public.accept_staff_invitation(
  p_token_hash text,
  p_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  invitation public.staff_invitations%rowtype;
  verified_email text;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or p_user_id is null then
    raise exception 'invalid_invitation' using errcode = '22023';
  end if;

  select lower(au.email)
    into verified_email
  from auth.users au
  where au.id = p_user_id;

  if verified_email is null then
    raise exception 'email_missing' using errcode = '42501';
  end if;

  select * into invitation
  from public.staff_invitations si
  where si.token_hash = p_token_hash
  for update;

  if not found
     or invitation.role <> 'staff'
     or invitation.accepted_at is not null
     or invitation.revoked_at is not null
     or invitation.expires_at <= now()
     or lower(invitation.email) <> verified_email then
    raise exception 'invalid_invitation' using errcode = '22023';
  end if;

  -- An Auth account can be invited if it has no NIGHTLIFE OS account
  -- yet. Never overwrite an existing profile, membership, or platform role.
  if exists (select 1 from public.profiles p where p.id = p_user_id)
     or exists (select 1 from public.branch_memberships bm where bm.user_id = p_user_id)
     or exists (select 1 from public.platform_admins pa where pa.user_id = p_user_id) then
    raise exception 'account_already_assigned' using errcode = '23505';
  end if;

  insert into public.profiles (id, display_name)
  values (p_user_id, invitation.name);

  insert into public.branch_memberships (user_id, venue_id, role, created_by)
  values (p_user_id, invitation.venue_id, 'staff', invitation.created_by);

  update public.staff_invitations
  set accepted_at = now(), accepted_user_id = p_user_id
  where id = invitation.id;

  return invitation.id;
end;
$$;

alter function public.accept_staff_invitation(text, uuid) owner to postgres;
revoke all on function public.accept_staff_invitation(text, uuid) from public, anon, authenticated;
grant execute on function public.accept_staff_invitation(text, uuid) to service_role;

comment on function public.accept_staff_invitation(text, uuid) is
  'Atomically accepts a one-time Staff invitation for a matching Auth email; service-role API only.';
