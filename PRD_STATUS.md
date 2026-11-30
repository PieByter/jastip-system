# Status Implementasi PRD — TitipGo MVP

Dokumen ini memetakan requirement di `PRD.md` v0.1 terhadap prototype di repo ini. Status ini diperbarui setelah penambahan admin Ops Console, alokasi kekurangan, klaim per baris, bulk status, dan dark mode.

Legenda:
- **✅ Done** — berjalan di prototype.
- **🟡 Partial** — alur UI/logic ada, tetapi belum memenuhi seluruh syarat produksi (mis. storage/DB/auth asli).
- **⬜ Not yet** — belum dikerjakan, umumnya P1/P2 atau pekerjaan backend.

## Ringkasan

| Area | Status |
| --- | --- |
| Etalase, pencarian, filter, detail item | ✅ |
| Cart, auth intent, checkout multi-trip | ✅ (state browser) |
| Pembayaran manual, antrean verifikasi admin | 🟡 (upload disimulasikan) |
| Tracking, timeline, ETA range, status per item | ✅ |
| Admin katalog/trip CRUD, bulk item, audit log | ✅ (single image upload belum real) |
| Shopping list, qty/harga aktual per varian | ✅ |
| Alokasi kekurangan FIFO | ✅ |
| Bulk status order | ✅ |
| Klaim per baris, evidence, cap refund | 🟡 (metadata bukti, belum storage) |
| Refund manual & auto-complete klaim | ✅ (manual transfer disimulasikan) |
| Kuitansi, print/PDF, share link, revoke | 🟡 (token demo, belum hash/DB) |
| Halaman pendukung (Trip Aktif, detail trip, cart, akun/alamat, FAQ, legal, verify landing) | ✅ |
| Expiry order + release kuota | ✅ (client sweep) |
| Supabase/Drizzle/RLS/server actions | 🟡 (scaffold siap; UI belum di-wire) |
| Payment gateway, WA/email, CSV, credit ledger | ⬜ (P1/P2) |

## 5.1 Etalase publik

| ID | Status | Catatan |
| --- | --- | --- |
| ST-1 | ✅ | Grid mobile-first, kartu item, badge negara, kuota, ETA. |
| ST-2 | ✅ | Filter negara/kota + searchParams shareable. |
| ST-3 | ✅ | Pencarian client-side, sort harga/terbaru/kuota. |
| ST-4 | ✅ | Detail, galeri multi-foto, varian, kuota, trip, cutoff, ETA. |
| ST-5 | ✅ | Item nonaktif/closed tidak tampil di listing; direct URL menampilkan status tidak tersedia. |
| ST-6 | ✅ | Filter trip, kategori, dan toko. |
| ST-7 | 🟡 | Metadata/OG dasar dan icon; belum sitemap/OG image per item. |

## 5.2 Auth & keranjang

| ID | Status | Catatan |
| --- | --- | --- |
| AU-1 | 🟡 | Login/register demo; belum Supabase Auth, Google OAuth, verifikasi email. |
| AU-2 | ✅ | Guest add-to-cart → login → intent diterapkan otomatis. |
| AU-3 | 🟡 | Unik per user/item/varian, tetapi disimpan di localStorage, bukan tabel. |
| AU-4 | ✅ | Harga/kuota/trip dihitung ulang; item berubah ditampilkan sebagai issue dan checkout diblokir sampai keranjang diperbaiki. |
| AU-5 | ⬜ | WhatsApp OTP (P2). |

## 5.3 Checkout & order

| ID | Status | Catatan |
| --- | --- | --- |
| CO-1 | ✅ | Cart dipecah per trip; redirect ke daftar order dengan penanda order baru. |
| CO-2 | 🟡 | Reservasi kuota di state lokal; belum statement SQL atomik/DB. |
| CO-3 | ✅ | Expiry 24 jam + sweep otomatis + kuota dikembalikan. |
| CO-4 | ✅ | Kode unik 3 digit. |
| CO-5 | ✅ | Alamat snapshot dan T&C version disimpan di order. |
| CO-6 | ✅ | Buyer cancel saat pending; request pembatalan setelah paid. |

## 5.4 Pembayaran manual

| ID | Status | Catatan |
| --- | --- | --- |
| PY-1 | 🟡 | Validasi tipe 5 MB dan preview; file hanya metadata/data URL demo, belum signed upload. |
| PY-2 | 🟡 | UI menyatakan private storage; belum bucket/signed URL asli. |
| PY-3 | ✅ | Antrean review, preview bukti, konfirmasi, tolak dengan alasan wajib. |
| PY-4 | ✅ | Guard status pembayaran mencegah konfirmasi ganda. |
| PY-5 | ⬜ | Payment gateway (P1). |

## 5.5 Tracking & estimasi

| ID | Status | Catatan |
| --- | --- | --- |
| TR-1 | ✅ | Timeline 7 tahap + event append-only di state. |
| TR-2 | ✅ | ETA range per trip; perubahan ETA menulis event ke setiap order dan tampil di timeline. |
| TR-3 | ✅ | Status per baris (`purchased`, `substituted`, `unavailable`, pending). |
| TR-4 | 🟡 | Tombol share WhatsApp manual; email/WA otomatis belum. |
| TR-5 | ⬜ | WhatsApp Business API (P2). |
| TR-6 | ⬜ | Realtime update (P2); refresh/focus revalidate belum di server. |

## 5.6 Admin

| ID | Status | Catatan |
| --- | --- | --- |
| AD-1 | 🟡 | CRUD item, varian, multi-foto + reorder, harga/kurs/kuota; upload Storage & Zod server belum. |
| AD-2 | ✅ | Toggle aktif dari tabel dengan audit. |
| AD-3 | ✅ | Bulk aktif/nonaktif, pindah trip, ubah kuota. |
| AD-4 | ✅ | CRUD trip, cutoff, ETA, kurs, kapasitas, featured. |
| AD-5 | ✅ | Agregasi per item + varian, hanya order paid/fulfillment; qty aktual dan harga aktual per baris. |
| AD-6 | ✅ | Alokasi FIFO berdasarkan `paid_at`; baris kurang ditandai dan masuk alur refund. |
| AD-7 | ✅ | Order board filter, detail, bulk status, ongkir/resi, delivered. |
| AD-8 | ✅ | Audit log untuk aksi admin + job sistem. |
| AD-9 | 🟡 | Duplikasi item ada; CSV import belum. |
| AD-10 | 🟡 | Statistik batch/trip; dashboard metrik P1 belum penuh. |

## 5.7 Pengiriman

| ID | Status | Catatan |
| --- | --- | --- |
| SH-1 | ✅ | Ongkir dikecualikan dari checkout dan dijelaskan. |
| SH-2 | ✅ | Kurir, local courier, pickup; COD ditunda. |
| SH-3 | ✅ | ARRIVED → input ongkir → AWAITING_SHIPPING_PAYMENT → buyer upload → konfirmasi → READY. |
| SH-4 | ✅ | Pickup tanpa ongkir → READY_TO_HANDOVER. |
| SH-5 | ⬜ | COD (P2). |
| SH-6 | ⬜ | Gabung kirim (P1). |
| SH-7 | ⬜ | Tarif kurir otomatis (P2). |

## 5.8 Pembatalan, klaim, refund

| ID | Status | Catatan |
| --- | --- | --- |
| RF-1 | ✅ | Request cancel/claim dengan status, alasan, keputusan, pelaku. |
| RF-2 | ✅ | Approval admin, refund minus komisi, release kuota baris pending, event. |
| RF-3 | ✅ | Klaim hanya setelah DELIVERED, per baris, satu klaim aktif per baris. |
| RF-4 | 🟡 | Picker 1–5 foto + 1 video dengan validasi; metadata saja, belum signed upload 50 MB. |
| RF-5 | ✅ | Approve/reject, refund penuh/sebagian, cap refund per baris, bukti transfer nama file. |
| RF-6 | ✅ | Auto-complete setelah jendela klaim (48 jam default). |
| RF-7 | ⬜ | Refund otomatis gateway (P2). |

## 5.9 Kuitansi & kredit

| ID | Status | Catatan |
| --- | --- | --- |
| RC-1 | ✅ | Transisi READY hanya via ongkir/pickup; pengiriman divalidasi terhadap total pembayaran confirmed (barang + ongkir) di state machine. |
| RC-2 | 🟡 | Kuitansi item + nomor urut; kuitansi pembayaran ongkir terpisah belum. |
| RC-3 | ✅ | Halaman kuitansi + print/save PDF + print CSS. |
| RC-4 | ✅ | Tombol share WhatsApp manual. |
| RC-5 | 🟡 | Share token + expiry + revoke ada; token demo belum 128-bit hash di DB. |
| CR-1..5 | ⬜ | Credit ledger/account (P1). |

## Arsitektur, data, keamanan

| Area | Status | Catatan |
| --- | --- | --- |
| Supabase Postgres + Drizzle | 🟡 | Skema 21 tabel + migration awal + config Drizzle sudah ada; migration belum dijalankan ke project. |
| Supabase Auth + RLS | 🟡 | Client/guard/auth action/callback + SQL RLS default-deny sudah ada; UI masih mock login. |
| Supabase Storage private | 🟡 | Bucket, policy, signed URL, dan validasi MIME/ukuran sudah ada; upload UI belum di-wire. |
| Server Actions / DAL + Zod | 🟡 | Contoh auth, checkout, query katalog/order, dan cron sudah ada; mayoritas UI masih client store. |
| Atomic quota reservation | 🟡 | Template `createOrdersFromCart` sudah memakai `UPDATE ... WHERE` + transaksi; belum diuji ke DB nyata. |
| Job expiry/auto-complete | 🟡 | Endpoint `/api/cron/sweep` + `vercel.json` sudah ada; belum deploy/uji. |
| Rate limit, MFA admin, Sentry | ⬜ | Hardening belum. |
| Dark/light mode | ✅ | Toggle persist, mengikuti preferensi sistem. |
| Print kuitansi mode gelap | ✅ | Print CSS memaksa tampilan putih. |

## Backend scaffold (siap diisi API key)

Fondasi produksi sudah ditambahkan ke repo. UI **belum** memakai backend ini; status requirement di atas tetap 🟡 sampai tiap flow di-wire dan diuji dengan Supabase nyata.

| Komponen | File | Isi |
| --- | --- | --- |
| Skema | `src/db/schema.ts` | 21 tabel + enum + index + check constraint. |
| Migration | `drizzle/0000_init.sql` | SQL awal hasil generate, sudah direview. |
| RLS/storage | `supabase/migrations/20261130000000_rls_storage.sql` | RLS default-deny, bucket, trigger profil, append-only, trigram. |
| DB client | `src/db/client.ts` | Pooler Supabase, `prepare: false`, pool kecil, lazy init. |
| Auth | `src/lib/auth.ts`, `src/lib/actions/auth.ts`, `src/proxy.ts`, `src/app/auth/callback/route.ts` | Guard role/ownership, login/register, refresh sesi, OAuth callback. |
| Storage | `src/lib/storage.ts` | Signed upload/download, validasi MIME/ukuran, path dari server. |
| DAL | `src/db/queries/catalog.ts`, `src/db/queries/orders.ts` | Query etalase/detail/trip, daftar & detail order dengan guard. |
| Checkout | `src/lib/actions/checkout.ts` | Validasi Zod, reservasi kuota atomik, kapasitas trip, satu order per trip, payment pending, event. |
| Cron | `src/app/api/cron/sweep/route.ts`, `src/lib/jobs/sweep.ts` | Expire + release kuota, auto-complete klaim, proteksi `CRON_SECRET`. |
| Seed/bootstrap | `src/db/seed.ts`, `scripts/create-admin.ts` | Seed katalog/settings dan admin pertama. |
| Env | `.env.example`, `src/lib/env.ts` | Template + validasi Zod yang lazy. |

### Langkah setelah API key tersedia

1. Isi `.env.local`, jalankan `npm run db:migrate`.
2. Terapkan `supabase/migrations/20261130000000_rls_storage.sql`.
3. Jalankan `npm run db:seed` lalu `npm run db:admin`.
4. Konfigurasi Site URL + redirect `/auth/callback` di Supabase.
5. Set environment dan `CRON_SECRET` di Vercel; cron sudah terjadwal di `vercel.json`.

### Wiring UI (vertical slice)

1. Etalase & detail item → `listStorefrontItems` / `getItemBySlug`.
2. Auth modal → `signInWithPassword` / `signUpWithPassword`.
3. Checkout → `createOrdersFromCart`; hapus pembuatan order client-side.
4. Upload bukti → signed upload + `verifyUploadedObject`.
5. Admin actions → server action dengan guard status, audit log, dan optimistic version.
6. Setelah semua flow server-side, hapus `localStorage` store demo.

## Rekomendasi milestone berikutnya

1. **Aktifkan backend (P0 produksi):** buat project Supabase, jalankan migration + RLS/storage, seed, bootstrap admin, lalu wire vertical slice etalase → auth → checkout → pembayaran.
2. **Hardening:** uji konkurensi checkout, uji IDOR, rate limit, audit akses bukti, MFA admin, Sentry, backup/PITR.
3. **P1:** payment gateway + webhook idempoten, notifikasi WA/email, CSV import, kredit buyer, SEO/sitemap/OG per item, dashboard metrik.
4. **UAT:** alur nyata dengan data operasional, uji refund/klaim, dan pengukuran metrik konversi/LCP.

> Catatan: prototype ini sudah mencakup mayoritas alur fungsional P0 dari sisi UX dan state machine, tetapi **belum production-ready** sampai backend, auth, storage, dan hardening di atas dikerjakan.
