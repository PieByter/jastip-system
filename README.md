# TitipGo — Prototype Sistem Jastip

Prototype web app jasa titip (pre-order lintas negara) yang dibangun dari `PRD.md` v0.1 dan `DESIGN.md` / empat layar referensi di folder `stitch_sistem_jastip_web_platform`.

Fokus prototype ini adalah **alur end-to-end yang bisa diklik**, bukan sekadar mockup statis:

1. Etalase publik dengan filter negara/kota/kategori, pencarian, trip hero, countdown cutoff, dan kuota bagasi.
2. Detail item, pilihan varian, transparansi kurs + fee, dan add to cart (guest dipaksa login lalu intent dilanjutkan otomatis).
3. Keranjang server-like (disimpan di browser) dan checkout yang **memecah cart per trip** sesuai PRD CO-1.
4. Pembayaran manual: nominal + kode unik 3 digit, upload bukti, antrean verifikasi admin, tolak dengan alasan, dan konfirmasi idempoten dari UI.
5. Tracking 7 tahap, status per baris (`purchased` / `unavailable` / `substituted`), timeline event, dan respons "tiba di hub".
6. Ongkir domestik terpisah: admin input ongkir → buyer upload bukti ongkir → admin konfirmasi → siap serah terima → resi → delivered.
7. Kuitansi digital bernomor urut, hash verifikasi, QR dekoratif, tombol cetak/PDF, dan share WhatsApp.
8. Claim center setelah `DELIVERED`, permintaan pembatalan, keputusan admin, refund manual, dan auto-complete klaim.
9. Admin Ops Console: matriks belanja agregat per item + toko, checklist status, antrean pembayaran dengan preview bukti, input ongkir/resi, kalkulator kurs, progress batch, dan update trip ke `IN_TRANSIT`.
10. Admin katalog: CRUD item + varian, toggle aktif, duplikasi, soft-delete, bulk aktif/nonaktif, pindah trip, dan ubah kuota.
11. Admin trip: CRUD batch, cutoff, ETA range, kurs, kapasitas koper, status trip, dan trip unggulan.
12. Admin order board: filter status/trip, detail order, konfirmasi/tolak pembayaran, progres fulfillment, input ongkir, resi, kirim, dan terima.
13. Klaim & refund: setujui dengan potongan komisi, tolak dengan alasan, refund pending → eksekusi transfer, serta riwayat keputusan di sisi buyer.
14. Audit log append-only, pengaturan fee/klaim/expiry, job otomatis expiry + auto-complete, dan halaman verifikasi kuitansi publik `/verify/[token]`.
15. **Dark & light mode** di seluruh halaman (storefront, checkout, tracking, kuitansi, verify, dan admin). Tema mengikuti preferensi sistem saat pertama kali dibuka, bisa diganti dari tombol matahari/bulan, dan tersimpan di `localStorage` (`titipgo-theme`).
16. Matriks belanja per varian + input **qty aktual dan harga aktual** per baris order.
17. **Alokasi kekurangan stok FIFO** (berdasarkan `paid_at`) dengan penandaan baris unavailable/partial dan catatan refund.
18. **Bulk status order** (`PURCHASING` → `IN_TRANSIT` → `ARRIVED`) dengan guard state machine.
19. Klaim **per baris barang**, evidence 1–5 foto + 1 video (validasi tipe/ukuran), cap refund sesuai nilai baris.
20. Guard transisi status, guard pelunasan sebelum kirim, dan **pencabutan tautan verifikasi kuitansi**.
21. Multi-foto item dengan reorder; perubahan ETA trip dicatat ke timeline setiap order aktif.
22. Keranjang mendeteksi item nonaktif/trip ditutup/kuota berubah dan memblokir checkout sampai diperbaiki.
23. Halaman template publik: daftar **Trip Aktif** + detail trip, **keranjang penuh**, **Akun & Alamat**, **Pusat Bantuan/FAQ**, **Syarat & Ketentuan**, **Kebijakan Privasi**, dan landing **Verifikasi Kuitansi**.

Status lengkap requirement per ID ada di [`PRD_STATUS.md`](./PRD_STATUS.md).

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Build produksi:

```bash
npm run build
npm start
```

## Fondasi backend (Supabase + Drizzle)

Fondasi produksi sudah disiapkan di repo. UI prototype **masih memakai localStorage**, jadi backend ini belum ter-wire ke halaman. Tujuannya supaya begitu API key Supabase tersedia, migrasi bisa dilakukan bertahap tanpa menulis ulang dari nol.

### Yang sudah ada

| Bagian | File | Isi |
| --- | --- | --- |
| Skema database | `src/db/schema.ts` | 21 tabel: profil, alamat, lokasi, trip, item, varian, gambar, cart, order, order item, payment, event, shipment, request/claim, evidence, refund, kuitansi, kredit, audit, settings. |
| Migration awal | `drizzle/0000_init.sql` | SQL hasil `drizzle-kit generate`, siap direview dan dijalankan. |
| RLS & storage | `supabase/migrations/20261130000000_rls_storage.sql` | RLS default-deny, bucket publik/privat, trigger profil, append-only event/audit, index trigram. |
| Koneksi DB | `src/db/client.ts` | `postgres.js` + Supabase pooler, `prepare: false`, pool kecil. |
| Supabase client | `src/lib/supabase/*` | Server, browser, dan service-role client. |
| Auth guard | `src/lib/auth.ts` | `getSessionUser`, `requireUser`, `requireAdmin`, ownership check. |
| Session refresh | `src/proxy.ts` | Proxy Next.js 16 untuk refresh cookie Supabase. |
| OAuth callback | `src/app/auth/callback/route.ts` | Exchange code + redirect aman. |
| Storage helper | `src/lib/storage.ts` | Signed upload/download URL, validasi MIME/ukuran setelah upload. |
| Query katalog | `src/db/queries/catalog.ts` | Etalase, detail item, trip. |
| Query order | `src/db/queries/orders.ts` | Daftar order buyer, order board admin, detail order dengan guard ownership. |
| Checkout server | `src/lib/actions/checkout.ts` | Reservasi kuota atomik, satu order per trip, payment pending, event. |
| Cron | `src/app/api/cron/sweep/route.ts` + `src/lib/jobs/sweep.ts` | Expire order + release kuota, auto-complete klaim. |
| Seed | `src/db/seed.ts` | Seed katalog + settings dari data demo. |
| Bootstrap admin | `scripts/create-admin.ts` | Buat user admin pertama via service role. |

### Setup setelah API key tersedia

1. **Buat project Supabase** di region `ap-southeast-1` (Singapore), lalu ambil URL, anon key, dan service role key.
2. **Salin environment**:
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Isi `DATABASE_URL` (pooler port `6543`), `DIRECT_URL` (port `5432`), key Supabase, `APP_URL`, dan `CRON_SECRET`.
3. **Jalankan migration Drizzle**:
   ```powershell
   npm run db:migrate
   ```
   Untuk review SQL sebelum apply: `npm run db:generate` lalu buka `drizzle/0000_init.sql`.
4. **Terapkan RLS + storage** lewat Supabase SQL Editor atau `psql`:
   ```powershell
   psql $env:DIRECT_URL -f supabase/migrations/20261130000000_rls_storage.sql
   ```
   Urutannya: migration Drizzle dulu, baru file ini.
5. **Seed katalog**:
   ```powershell
   npm run db:seed
   ```
6. **Buat admin pertama** (isi `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env.local`):
   ```powershell
   npm run db:admin
   ```
7. **Konfigurasi Auth Supabase**:
   - Site URL: `http://localhost:3000`
   - Redirect URL: `http://localhost:3000/auth/callback` dan `https://<domain>/auth/callback`
   - Aktifkan Google OAuth jika diperlukan.
8. **Deploy**:
   - Set environment yang sama di Vercel.
   - Region function sudah diset `sin1` di `vercel.json`.
   - Cron `/api/cron/sweep` berjalan tiap 15 menit; `CRON_SECRET` wajib sama dengan environment Vercel. Jadwal 15 menit membutuhkan Vercel Pro — di Hobby sesuaikan `vercel.json` (mis. harian) atau pakai `pg_cron` Supabase.
9. **Cek koneksi** setelah key masuk:
   ```powershell
   npm run db:studio       # inspeksi tabel
   npm run db:check        # validasi konsistensi migration
   ```

### Urutan wiring UI berikutnya

1. Ganti pembacaan `src/lib/data.ts` di etalase/detail dengan `src/db/queries/catalog.ts`.
2. Ganti modal auth demo dengan `signInWithPassword` / `signUpWithPassword` di `src/lib/actions/auth.ts`.
3. Ganti `createOrders` di `src/lib/store.tsx` dengan `createOrdersFromCart`.
4. Pindahkan upload bukti bayar ke signed upload `src/lib/storage.ts`.
5. Ganti aksi admin (konfirmasi bayar, fulfillment, refund) menjadi server action dengan guard status + audit log.
6. Hapus bertahap ketergantungan `localStorage` setelah setiap flow sudah server-side.

> Catatan keamanan: RLS diaktifkan default-deny untuk `anon`/`authenticated`. Aplikasi mengakses data lewat Drizzle (role `postgres` via pooler) yang mem-bypass RLS; otorisasi utama tetap di DAL/server action. Jangan query tabel langsung dari browser.

## Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| Buyer | `adinda@titipgo.id` | bebas (mis. `demo123`) |
| Admin | `nadya@titipgo.id` | bebas (mis. `demo123`) |

Selain form login, modal auth punya tombol cepat **Masuk Pembeli** dan **Masuk Admin**. Data demo disimpan di `localStorage` (`titipgo-demo-state-v2`) supaya refresh tidak menghilangkan order.

Reset data kapan saja dari menu avatar → **Reset Data Demo**, atau dari sidebar Admin → **Reset**.

## Alur demo yang disarankan

1. Di etalase, tambahkan **Shiseido Fino** ke keranjang → checkout → isi T&C → buat pesanan.
2. Di halaman tracking, klik **Bayar & Unggah Bukti** → **Gunakan contoh bukti transfer (demo)** → kirim.
3. Buka **Admin Hub** → antrean review pembayaran → **Konfirmasi**.
4. Kembali ke tracking buyer: status berubah menjadi `PAID`, kuitansi terbit, item masuk matriks belanja admin.
5. Di Admin, ubah checklist item, lalu **Update Status Trip ke IN_TRANSIT** (aktif setelah semua baris resolve).
6. Untuk demo ongkir: buka order `#TITIP-TYO-8821` (berstatus ARRIVED) → bayar ongkir → konfirmasi di Admin → isi resi & tandai dikirim → tandai diterima → klaim.
7. Buka **Klaim & Refund** untuk melihat request pembatalan seed pada order `#TITIP-TYO-8823`, setujui dengan/tanpa eksekusi refund, lalu eksekusi dari panel refund pending.
8. Buka **Katalog Item** dan **Trip & Batch** untuk mencoba CRUD, toggle aktif, bulk action, dan perubahan kurs/kuota.
9. Cek jejak aksi di **Audit Log**, ubah kebijakan di **Pengaturan**, lalu buka tautan verifikasi kuitansi `/verify/<share-token>`.

## Peta route

| Route | Isi |
| --- | --- |
| `/` | Etalase, trip hero, filter, kartu item, panel transparansi biaya |
| `/trips` | Daftar trip aktif + riwayat batch |
| `/trips/[id]` | Detail trip, rute/jadwal, kebijakan, item trip |
| `/items/[slug]` | Detail item, varian, kuota, jadwal trip, rincian biaya |
| `/cart` | Halaman keranjang penuh (selain drawer) |
| `/checkout` | Checkout multi-trip, alamat snapshot, serah terima, upload bukti |
| `/orders` | Daftar pesanan buyer + filter status |
| `/orders/[code]` | Tracking 7 tahap, timeline, pembayaran, ongkir, klaim, refund, kuitansi |
| `/orders/[code]/receipt` | Kuitansi digital siap cetak / simpan PDF + salin tautan verifikasi |
| `/account` | Profil, alamat utama, preferensi, keamanan sesi |
| `/verify` | Landing input token verifikasi kuitansi |
| `/verify/[token]` | Halaman publik verifikasi kuitansi |
| `/faq` | Pusat bantuan dan pertanyaan umum |
| `/terms` | Syarat & ketentuan |
| `/privacy` | Kebijakan privasi (UU PDP) |
| `/admin` | Matriks belanja, checklist, review pembayaran, ongkir/resi |
| `/admin/items` | Katalog item, varian, kuota, bulk action |
| `/admin/trips` | Trip, batch, kurs, ETA, kapasitas koper |
| `/admin/orders` | Order board dan aksi fulfillment |
| `/admin/requests` | Review klaim, pembatalan, dan refund |
| `/admin/audit` | Audit log admin + job otomatis |
| `/admin/settings` | Fee, komisi, jendela klaim, batas bayar |

## Catatan implementasi prototype

- UI demo masih menyimpan state di `localStorage`. Fondasi Supabase/Drizzle/Storage sudah disiapkan (lihat bagian di atas), tetapi belum di-wire ke halaman. Semua transisi penting (`createOrders`, `submitPayment`, `confirmPayment`, `setShipping`, `markShipped`, `markDelivered`, `setFulfillmentByItem`, `setTripInTransit`, `decideRequest`, `executeRefund`, `sweepAutomation`) sudah dipisahkan di `src/lib/store.tsx` sehingga mudah diganti ke server action/DAL.
- Job otomatis berjalan di client setiap menit selama tab terbuka: order `PENDING_PAYMENT` yang lewat batas menjadi `EXPIRED` dan kuota dikembalikan; order `DELIVERED` tanpa klaim aktif menjadi `COMPLETED` setelah jendela klaim.
- Upload bukti hanya menyimpan nama file + data URL preview untuk demo. Di produksi gunakan signed upload URL ke bucket private Supabase Storage, validasi MIME/ukuran di server, dan signed download URL.
- Gambar produk diambil dari aset referensi desain di `public/products/`; bukti transfer contoh ada di `public/payment-proof.jpg`.
- QR kuitansi bersifat visual (bukan QR payload asli); tautan verifikasi memakai token pada halaman `/verify/[token]`. Di produksi token 128-bit disimpan sebagai hash dan diverifikasi terhadap database.
- Theme light/dark memakai CSS variables (`src/app/globals.css`) dan class `.dark` di `<html>`. Script kecil di layout memasang tema sebelum paint untuk menghindari flash, lalu toggle menyimpan pilihan di `localStorage`.
- Audit log pada demo disimpan di state yang sama. Di produksi harus append-only, aktor diambil dari sesi server, dan akses bukti transfer ikut dicatat.
- Sudah di-scaffold tetapi belum tersambung ke UI: Supabase Auth, RLS, signed upload Storage, DAL, checkout atomik, dan cron sweep. Belum diimplementasikan: payment gateway, notifikasi email/WA API, CSV import, credit ledger (P1), dan integrasi tarif kurir. Semua item tersebut sudah tercatat di PRD sebagai P1/P2 atau production hardening. Lihat `PRD_STATUS.md` untuk gap per requirement.
- Angka kurs, ETA, dan tanggal pada seed adalah data demo; beberapa tanggal sengaja dibuat di sekitar November–Desember 2026 untuk memperlihatkan seluruh state.

## Struktur singkat

```
src/
  app/
    page.tsx                     etalase
    items/[slug]/page.tsx        detail item
    checkout/page.tsx            checkout multi-trip
    orders/page.tsx              daftar pesanan
    orders/[code]/page.tsx       tracking + timeline + refund
    orders/[code]/receipt/       kuitansi
    verify/[token]/page.tsx      verifikasi kuitansi publik
    admin/page.tsx               matriks belanja
    admin/items/                 katalog CRUD + bulk action
    admin/trips/                 trip & batch CRUD
    admin/orders/                order board & fulfillment
    admin/requests/              klaim, pembatalan, refund
    admin/audit/                 audit log
    admin/settings/              pengaturan fee & SLA
  components/                    header, hero, kartu, drawer, modal, admin shell, dll.
  lib/
    data.ts                      seed trip/item/order/audit
    store.tsx                    state machine + persistence + automation
    types.ts                     model data
    format.ts / status.ts        formatter & label status
```

