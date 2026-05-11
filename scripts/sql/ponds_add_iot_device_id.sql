-- Chạy một lần trong Supabase SQL Editor.
-- Gắn mã thiết bị (deviceId trong payload ingest) với ao để cảnh báo IoT tự khớp ao mới.

alter table public.ponds add column if not exists iot_device_id text;

create unique index if not exists ponds_iot_device_id_unique
  on public.ponds (iot_device_id)
  where iot_device_id is not null;
