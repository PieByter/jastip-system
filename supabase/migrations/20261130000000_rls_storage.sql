-- ---------------------------------------------------------------------------
-- TitipGo — RLS, storage, trigger, dan index tambahan
--
-- Jalankan SETELAH migration Drizzle (`drizzle/0000_init.sql`).
-- File ini sengaja terpisah karena mengelola objek milik Supabase:
-- `auth.*`, `storage.*`, extension, trigger, dan policy.
--
-- Model keamanan:
-- - Aplikasi mengakses data lewat Drizzle (role `postgres` via pooler) yang
--   mem-bypass RLS. Otorisasi utama ada di DAL/server action.
-- - RLS diaktifkan di semua tabel public dengan DEFAULT DENY (tanpa policy)
--   sebagai defense-in-depth jika anon key bocor.
-- - Client Supabase hanya dipakai untuk Auth dan Storage.
-- ---------------------------------------------------------------------------

create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- FK profiles -> auth.users (tidak dibuat Drizzle karena auth milik Supabase)
-- ---------------------------------------------------------------------------
alter table public.profiles
  drop constraint if exists profiles_id_auth_users_id_fk;

alter table public.profiles
  add constraint profiles_id_auth_users_id_fk
  foreign key (id) references auth.users (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Nomor kuitansi berurutan
-- ---------------------------------------------------------------------------
create sequence if not exists public.receipt_no_seq start with 1 increment by 1;

-- ---------------------------------------------------------------------------
-- RLS: default deny
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles',
    'addresses',
    'locations',
    'trips',
    'items',
    'item_variants',
    'item_images',
    'cart_items',
    'orders',
    'order_items',
    'payments',
    'order_events',
    'shipments',
    'order_requests',
    'request_evidence',
    'refunds',
    'receipts',
    'credit_accounts',
    'credit_ledger',
    'audit_logs',
    'settings'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end
$$;

-- Tidak ada policy untuk anon/authenticated. Akses hanya lewat server
-- (Drizzle dengan role yang mem-bypass RLS). Jika nanti memakai Supabase
-- client langsung untuk Realtime, tambahkan policy SELECT yang sempit di sini.

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'item-images',
    'item-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'payment-proofs',
    'payment-proofs',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  ),
  (
    'claim-evidence',
    'claim-evidence',
    false,
    52428800,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
  ),
  (
    'refund-proofs',
    'refund-proofs',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Bucket publik item-images boleh dibaca siapa saja.
drop policy if exists "Public read item images" on storage.objects;
create policy "Public read item images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'item-images');

-- Bucket privat (payment-proofs, claim-evidence, refund-proofs) sengaja tidak
-- punya policy. Upload/download memakai signed URL yang dibuat server dengan
-- service role, dan setiap akses dicatat di audit log.

-- ---------------------------------------------------------------------------
-- Profil otomatis saat user auth dibuat
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, role)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'buyer'), '@', 1)
    ),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    'buyer'
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = case
      when public.profiles.name = '' then excluded.name
      else public.profiles.name
    end,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- updated_at otomatis
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles',
    'addresses',
    'trips',
    'items',
    'item_variants',
    'cart_items',
    'orders',
    'order_items',
    'payments',
    'shipments',
    'order_requests',
    'refunds',
    'credit_accounts',
    'settings'
  ]
  loop
    execute format(
      'drop trigger if exists %I on public.%I',
      table_name || '_set_updated_at',
      table_name
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      table_name || '_set_updated_at',
      table_name
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Append-only: order_events & audit_logs
-- ---------------------------------------------------------------------------
create or replace function public.prevent_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Tabel % bersifat append-only; % tidak diizinkan', tg_table_name, tg_op;
end;
$$;

drop trigger if exists order_events_append_only on public.order_events;
create trigger order_events_append_only
  before update or delete on public.order_events
  for each row execute function public.prevent_mutation();

drop trigger if exists audit_logs_append_only on public.audit_logs;
create trigger audit_logs_append_only
  before update or delete on public.audit_logs
  for each row execute function public.prevent_mutation();

-- ---------------------------------------------------------------------------
-- Index pencarian (pg_trgm)
-- ---------------------------------------------------------------------------
create index if not exists items_name_trgm_idx
  on public.items using gin (name gin_trgm_ops);
create index if not exists items_brand_trgm_idx
  on public.items using gin (brand gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Komentar skema
-- ---------------------------------------------------------------------------
comment on table public.settings is
  'Key-value pengaturan global. Nilai disimpan sebagai jsonb.';
comment on table public.order_events is
  'Append-only timeline order. Jangan update/delete.';
comment on table public.audit_logs is
  'Append-only audit trail aksi admin dan job sistem.';
comment on table public.receipts is
  'Kuitansi immutable. Koreksi dilakukan dengan void + terbitkan kuitansi baru.';
