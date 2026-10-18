-- Run this migration in Supabase SQL Editor before using the Delete pond action.

create table if not exists public.pond_deletion_history (
  id uuid primary key default gen_random_uuid(),
  original_pond_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid,
  code text not null,
  name text not null,
  species_id uuid,
  species_name text,
  status text,
  area numeric,
  stocking_date timestamptz,
  culture_start_date timestamptz,
  stocking_quantity numeric,
  iot_device_id text,
  deleted_by uuid references auth.users(id) on delete set null,
  deleted_at timestamptz not null default now()
);

alter table public.ponds add column if not exists deleted_at timestamptz;
alter table public.pond_deletion_history add column if not exists restored_at timestamptz;

create index if not exists pond_deletion_history_user_id_idx
  on public.pond_deletion_history(user_id, deleted_at desc);

alter table public.pond_deletion_history enable row level security;

drop policy if exists "Users can view their deleted ponds" on public.pond_deletion_history;
create policy "Users can view their deleted ponds"
  on public.pond_deletion_history for select
  using (user_id = auth.uid());

create or replace function public.delete_pond_with_history(p_pond_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.pond_deletion_history (
    original_pond_id,
    user_id,
    farm_id,
    code,
    name,
    species_id,
    species_name,
    status,
    area,
    stocking_date,
    culture_start_date,
    stocking_quantity,
    iot_device_id,
    deleted_by
  )
  select
    p.id,
    p.user_id,
    p.farm_id,
    p.code,
    p.name,
    p.species_id,
    s.name,
    p.status,
    p.area,
    p.stocking_date,
    p.culture_start_date,
    p.stocking_quantity,
    p.iot_device_id,
    auth.uid()
  from public.ponds p
  left join public.species s on s.id = p.species_id
  where p.id = p_pond_id
    and p.user_id = auth.uid()
    and p.deleted_at is null;

  if not found then
    raise exception 'Pond not found or access denied';
  end if;

  update public.ponds
  set deleted_at = now()
  where id = p_pond_id
    and user_id = auth.uid();
end;
$$;

create or replace function public.restore_pond_from_history(p_pond_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ponds
  set deleted_at = null
  where id = p_pond_id
    and user_id = auth.uid()
    and deleted_at is not null;

  if not found then
    raise exception 'Pond not found or access denied';
  end if;

  update public.pond_deletion_history
  set restored_at = now()
  where original_pond_id = p_pond_id
    and user_id = auth.uid()
    and restored_at is null;
end;
$$;

revoke all on function public.delete_pond_with_history(uuid) from public;
grant execute on function public.delete_pond_with_history(uuid) to authenticated;
revoke all on function public.restore_pond_from_history(uuid) from public;
grant execute on function public.restore_pond_from_history(uuid) to authenticated;