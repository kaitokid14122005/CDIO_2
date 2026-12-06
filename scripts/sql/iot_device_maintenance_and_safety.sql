-- ============================================================================
-- Migration: IoT Multi-Device, Electrical Safety Checks, Calibration & History
-- Optimized with Supabase RLS Best Practices ((select auth.uid()) + indexes)
-- ============================================================================

-- 1. IoT Devices table (supports multiple probes/stations per pond & per-device token)
create table if not exists public.iot_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  device_code text not null,
  name text not null,
  position_label text default 'Góc xa quạt nước (vùng DO thấp nhất)',
  depth_cm integer default 80,
  power_source text default 'solar_12v',
  galvanic_isolation boolean default true,
  device_api_key text,
  installed_at timestamptz default now(),
  last_seen_at timestamptz,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  unique(user_id, device_code)
);

create index if not exists iot_devices_user_id_idx on public.iot_devices(user_id);
create index if not exists iot_devices_pond_id_idx on public.iot_devices(pond_id);
create index if not exists iot_devices_device_code_idx on public.iot_devices(device_code);

alter table public.iot_devices enable row level security;
grant select, insert, update, delete on table public.iot_devices to authenticated;

drop policy if exists "Users manage own iot_devices" on public.iot_devices;
create policy "Users manage own iot_devices"
  on public.iot_devices for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Sensor Calibrations table (tracks probe drift & calibration due dates)
create table if not exists public.sensor_calibrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_code text not null,
  pond_id uuid references public.ponds(id) on delete set null,
  sensor_type text not null,
  calibrated_at timestamptz not null default now(),
  next_due_at timestamptz not null,
  reference_value numeric not null,
  measured_value numeric not null,
  drift_offset numeric generated always as (measured_value - reference_value) stored,
  technician text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists sensor_calibrations_user_id_idx on public.sensor_calibrations(user_id);
create index if not exists sensor_calibrations_device_idx
  on public.sensor_calibrations(device_code, sensor_type, calibrated_at desc);

alter table public.sensor_calibrations enable row level security;
grant select, insert, update, delete on table public.sensor_calibrations to authenticated;

drop policy if exists "Users manage own sensor_calibrations" on public.sensor_calibrations;
create policy "Users manage own sensor_calibrations"
  on public.sensor_calibrations for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. Device Maintenance & Electrical Leakage Safety Logs
create table if not exists public.device_maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_code text not null,
  pond_id uuid references public.ponds(id) on delete set null,
  performed_at timestamptz not null default now(),
  action text not null,
  stray_voltage_ac_mv numeric,
  stray_voltage_dc_mv numeric,
  insulation_mohm numeric,
  rcd_30ma_ok boolean default true,
  cross_probe_ok boolean default true,
  fish_behavior text default 'normal',
  safety_verdict text default 'safe',
  technician text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists device_maintenance_logs_user_idx
  on public.device_maintenance_logs(user_id, performed_at desc);
create index if not exists device_maintenance_logs_pond_idx
  on public.device_maintenance_logs(pond_id);

alter table public.device_maintenance_logs enable row level security;
grant select, insert, update, delete on table public.device_maintenance_logs to authenticated;

drop policy if exists "Users manage own device_maintenance_logs" on public.device_maintenance_logs;
create policy "Users manage own device_maintenance_logs"
  on public.device_maintenance_logs for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 4. Immutable Alert Incident History
create table if not exists public.alert_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete cascade,
  device_code text,
  pond_name text,
  type text not null,
  message text not null,
  value numeric,
  min_threshold numeric,
  max_threshold numeric,
  severity text not null default 'warning',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists alert_history_user_id_idx on public.alert_history(user_id);
create index if not exists alert_history_pond_idx
  on public.alert_history(pond_id, created_at desc);

alter table public.alert_history enable row level security;
grant select, insert, update on table public.alert_history to authenticated, anon;

drop policy if exists "Users view own alert_history" on public.alert_history;
create policy "Users view own alert_history"
  on public.alert_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Ingest insert alert_history" on public.alert_history;
create policy "Ingest insert alert_history"
  on public.alert_history for insert
  to anon, authenticated
  with check (pond_id is not null);

notify pgrst, 'reload schema';

-- 5. Safe Device Lookup & Incident Resolution for Ingest Endpoint (works without exposing device_api_key)
create or replace function public.lookup_device_for_ingest(
  p_device_code text,
  p_api_key text default null
)
returns table (
  found boolean,
  pond_id uuid,
  status text,
  has_custom_key boolean,
  key_valid boolean,
  has_overdue_calibration boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dev record;
  v_overdue boolean := false;
  v_has_key boolean := false;
  v_valid boolean := true;
begin
  select d.id, d.pond_id, d.status, d.device_api_key
  into v_dev
  from public.iot_devices d
  where d.device_code = trim(p_device_code)
  limit 1;

  if not found then
    return query select false, null::uuid, null::text, false, true, false;
    return;
  end if;

  v_has_key := (v_dev.device_api_key is not null and length(trim(v_dev.device_api_key)) > 0);
  if v_has_key then
    v_valid := (coalesce(p_api_key, '') = trim(v_dev.device_api_key));
  end if;

  select exists (
    select 1
    from public.sensor_calibrations c
    where c.device_code = trim(p_device_code)
      and c.next_due_at < now()
  ) into v_overdue;

  if v_valid and v_dev.status <> 'retired' then
    update public.iot_devices
    set last_seen_at = now()
    where id = v_dev.id;
  end if;

  return query select true, v_dev.pond_id, v_dev.status, v_has_key, v_valid, v_overdue;
end;
$$;

grant execute on function public.lookup_device_for_ingest(text, text) to anon, authenticated;

create policy "Ingest select open alert_history"
  on public.alert_history for select
  to anon
  using (resolved_at is null);

create policy "Ingest resolve open alert_history"
  on public.alert_history for update
  to anon, authenticated
  using (resolved_at is null)
  with check (pond_id is not null);

notify pgrst, 'reload schema';
