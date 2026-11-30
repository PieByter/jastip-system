# Supabase — migration & setup

Folder ini berisi objek yang tidak dikelola Drizzle: RLS, storage bucket,
trigger `auth.users`, dan index trigram.

## Urutan apply

1. **Migration Drizzle** (tabel public):
   ```powershell
   npm run db:migrate
   ```
   Ini menjalankan `drizzle/*.sql` memakai `DIRECT_URL`.

2. **RLS + storage + trigger**:
   ```powershell
   psql $env:DIRECT_URL -f supabase/migrations/20261130000000_rls_storage.sql
   ```
   Bisa juga copy-paste isi file ke Supabase SQL Editor.

3. **Seed katalog + settings**:
   ```powershell
   npm run db:seed
   ```

4. **Admin pertama**:
   ```powershell
   npm run db:admin
   ```

## Verifikasi

Jalankan di SQL Editor:

```sql
-- Harus 21 tabel public
select count(*) as public_tables
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE';

-- Semua harus rowsecurity = true
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Bucket harus ada 4
select id, public, file_size_limit
from storage.buckets
order by id;

-- Settings harus terisi
select key, value from public.settings order by key;

-- Katalog demo
select code, title, status from public.trips order by code;
select slug, name, reserved_qty, quota from public.items order by slug;

-- Profiles admin
select id, email, role from public.profiles order by created_at;
```

## Perubahan skema berikutnya

1. Edit `src/db/schema.ts`.
2. Generate SQL baru:
   ```powershell
   npm run db:generate
   ```
3. **Review** file `drizzle/000N_*.sql` sebelum apply.
4. Jalankan:
   ```powershell
   npm run db:migrate
   ```
5. Jika menambah tabel public, tambahkan nama tabel ke array RLS di
   `supabase/migrations/` (atau buat migration RLS baru).

> Jangan menghapus folder `drizzle/meta/`. Folder itu menyimpan snapshot
> schema yang dipakai Drizzle untuk membuat migration berikutnya.

## Troubleshooting

| Gejala | Penyebab / solusi |
| --- | --- |
| `prepared statement "s0" already exists` | Koneksi memakai port `6543` tapi `prepare` tidak dimatikan. `src/db/client.ts` sudah memakai `prepare: false`; pastikan tidak membuat client postgres lain. |
| `permission denied for schema auth` | Jalankan SQL sebagai `postgres` lewat SQL Editor, bukan anon key. |
| `relation "auth.users" does not exist` | `DIRECT_URL` menunjuk project Supabase yang salah. |
| Data terbaca padahal RLS aktif | Koneksi Drizzle memakai role owner/service yang mem-bypass RLS. Ini memang desainnya; otorisasi ada di DAL. Jangan query tabel dari browser dengan anon key. |
| `new row violates check constraint "items_quota_check"` | `reserved_qty` melebihi `quota`. Perbaiki data seed atau quota. |
| `Tabel order_events bersifat append-only` saat hapus data | Memang disengaja. Jangan hapus order; gunakan status `CANCELLED`/`EXPIRED`. Untuk reset database lokal, drop schema lalu migrate ulang. |
| Cron 401 | Header `Authorization: Bearer <CRON_SECRET>` tidak cocok. Set `CRON_SECRET` yang sama di Vercel dan lokal. |
| Migration ingin membuat `auth.users` | Jangan import `auth` schema ke `src/db/schema.ts`. FK ke `auth.users` ditambahkan manual di file RLS. |
