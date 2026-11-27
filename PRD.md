# PRD: Sistem Jastip

Draft v0.1 · 26 November 2026 · Stack: Next.js, Drizzle ORM, Supabase (Postgres, Auth, Storage), Vercel

## 1. Ringkasan

Web app jastip (jasa titip) dengan etalase publik yang bisa dilihat tanpa login. Akun baru dibutuhkan hanya saat pembeli menambahkan barang ke keranjang. Admin mengelola barang, mengonfirmasi pembayaran, mengecek barang yang sudah dibeli (checklist), dan memperbarui status pengiriman. Pembeli bisa melacak pesanan dari konfirmasi pembayaran sampai barang diterima, lengkap dengan estimasi tiba.

**Tujuan MVP**

- Pembeli bisa browse, filter per negara/kota, checkout, upload bukti bayar, dan tracking tanpa tanya manual via chat.
- Admin bisa memproses satu trip dari awal sampai akhir (konfirmasi bayar, belanja, kirim) dengan klik minimum.
- Tidak ada overselling pada barang berkuota.

**Non-goals MVP**: payment gateway otomatis, multi-vendor/marketplace, scraping harga otomatis, refund otomatis, aplikasi mobile native.

## 2. Keputusan Domain yang Harus Dikunci Dulu

Beberapa keputusan ini mengubah skema data. Lebih murah diputuskan sekarang daripada migrasi nanti.

**2.1 Trip/Batch sebagai entitas kelas satu.** Di jastip, estimasi tiba, cutoff order, kurs, dan status pengiriman melekat pada *trip* (mis. "Tokyo, berangkat 15 Des, cutoff 10 Des"), bukan pada item. Item punya `trip_id` (wajib di MVP karena semua item pre-order, baru nullable saat ready stock hadir). Filter negara/kota tetap ada di level item sesuai kebutuhan, tapi ETA dan tracking diturunkan dari trip.

**2.2 Satu order = satu trip.** Kalau keranjang berisi item dari trip berbeda, checkout memecahnya menjadi beberapa order (satu per trip). Alternatif satu order multi-trip membuat status, ETA, dan pengiriman ambigu. Trade-off: pembeli melihat beberapa kode order dan bisa kena beberapa ongkir/kode unik; mitigasi dengan satu halaman checkout yang merangkum semuanya.

**2.3 Murni pre-order per trip di MVP.** Semua item adalah *pre-order* dengan kuota opsional dan terikat ke satu trip. Ready stock (model olshop biasa) ditunda ke P2. Kolom `availability_type` tetap ada supaya tidak perlu migrasi nanti, tapi hanya bernilai `preorder` sekarang.

**2.4 Varian dimodelkan dari awal** (ukuran, warna, dll), minimal sebagai tabel `item_variants` yang boleh kosong. Kuota dan harga bisa per varian, dan retrofit ke order\_items yang sudah berjalan itu menyakitkan.

**2.5 Harga = harga asal (mata uang asing) + kurs + fee jastip + ongkir.** Semua dikalkulasi server-side, di-*snapshot* ke order\_items saat checkout. Cart tidak menyimpan harga.

## 3. Persona dan Hak Akses

| Role | Akses |
| --- | --- |
| Guest | Lihat etalase, detail item, filter, info trip/ETA. Tidak bisa add to cart. |
| Buyer (login) | Semua akses guest, plus keranjang, checkout, upload bukti bayar, riwayat dan tracking order milik sendiri, kelola alamat. |
| Admin | CRUD item/trip, aktif/nonaktif item, konfirmasi/tolak pembayaran, checklist belanja, update status order dan resi, lihat semua order, audit log. |

Desain RBAC siap untuk role tambahan (mis. `staff` tanpa akses konfirmasi pembayaran), tapi MVP cukup `buyer` dan `admin`.

## 4. User Journey Utama

**Buyer**

1. Buka etalase, filter negara/kota, buka detail item.
2. Klik "Tambah ke keranjang" sebagai guest, diarahkan ke login/daftar, setelah sukses aksi tersebut otomatis diterapkan (intent disimpan lewat `returnTo` + payload ringan, bukan dibuang).
3. Checkout: pilih alamat, ringkasan harga, buat order. Order berstatus `PENDING_PAYMENT` dengan batas waktu bayar.
4. Transfer sesuai nominal (termasuk kode unik), upload bukti bayar.
5. Admin konfirmasi, buyer melihat status berubah di halaman tracking.
6. Tracking sampai `DELIVERED`, dengan estimasi tiba dan riwayat perubahan estimasi.

**Admin**

1. Buat trip dan item (bulk-friendly), publish.
2. Review antrean pembayaran, konfirmasi atau tolak dengan alasan.
3. Saat trip masuk fase belanja, buka *Shopping List* (agregasi per item lintas order), centang yang sudah dibeli, catat qty aktual dan harga aktual.
4. Update status trip (in transit, tiba), input resi kurir domestik atau tandai siap diambil.
5. Tutup order dan trip.

## 5. Functional Requirements

Prioritas: **P0** wajib MVP, **P1** segera setelah MVP, **P2** nanti.

### 5.1 Etalase publik

| ID | Requirement | Prio |
| --- | --- | --- |
| ST-1 | Grid item responsif mobile-first, kartu: foto, nama, harga IDR, badge negara/kota, badge sisa kuota/ETA. | P0 |
| ST-2 | Filter negara, kota, atau kombinasi (kota hanya relevan jika item punya kota). Facet kota bergantung pada negara terpilih. Filter tersimpan di URL (searchParams) agar shareable. | P0 |
| ST-3 | Pencarian nama (Postgres full-text atau `pg_trgm`), sort harga/terbaru. | P0 |
| ST-4 | Halaman detail: galeri, deskripsi, varian, kuota, trip terkait, estimasi tiba, cutoff order. | P0 |
| ST-5 | Item nonaktif atau trip closed tidak tampil di listing. Akses langsung via URL menampilkan status "tidak tersedia", bukan 404, agar link yang sudah dishare tidak mati. | P0 |
| ST-6 | Filter by trip/batch, kategori. | P1 |
| ST-7 | SEO: metadata, OG image per item, sitemap. | P1 |

### 5.2 Auth dan Keranjang

| ID | Requirement | Prio |
| --- | --- | --- |
| AU-1 | Supabase Auth: email+password dan Google OAuth. Email verification wajib sebelum checkout. | P0 |
| AU-2 | Add to cart oleh guest memicu login, lalu aksi dilanjutkan otomatis. | P0 |
| AU-3 | Cart tersimpan server-side (tabel `cart_items`), unik per `(user_id, item_id, variant_id)`. | P0 |
| AU-4 | Cart menghitung ulang harga dan ketersediaan setiap dibuka. Perubahan harga atau item nonaktif ditampilkan eksplisit, bukan diam-diam. | P0 |
| AU-5 | Login via nomor WhatsApp (OTP). Pasar Indonesia sangat WA-centric. | P2 |

### 5.3 Checkout dan Order

| ID | Requirement | Prio |
| --- | --- | --- |
| CO-1 | Checkout memecah cart menjadi order per trip. | P0 |
| CO-2 | Reservasi kuota atomik saat order dibuat (lihat bagian 9). | P0 |
| CO-3 | Order punya `expires_at` (default 24 jam). Lewat batas tanpa bukti bayar: `EXPIRED`, kuota dikembalikan. | P0 |
| CO-4 | Kode unik 3 digit ditambahkan ke total untuk memudahkan rekonsiliasi transfer manual. | P0 |
| CO-5 | Alamat disimpan sebagai snapshot di order (alamat di profil bisa berubah belakangan). | P0 |
| CO-6 | Buyer boleh membatalkan selama `PENDING_PAYMENT`. Setelah bayar, pembatalan lewat admin. | P0 |

### 5.4 Pembayaran (manual, dikonfirmasi admin)

| ID | Requirement | Prio |
| --- | --- | --- |
| PY-1 | Upload bukti bayar (jpg/png/webp/pdf, maks 5 MB) langsung ke Supabase Storage via signed upload URL. | P0 |
| PY-2 | Bucket bukti bayar **private**; admin dan pemilik order melihat lewat signed URL berumur pendek. | P0 |
| PY-3 | Admin: antrean pembayaran dengan filter status, tombol Konfirmasi / Tolak (alasan wajib). Tolak mengembalikan order ke `PENDING_PAYMENT` selama belum expired. | P0 |
| PY-4 | Konfirmasi idempoten: klik ganda atau dua admin sekaligus hanya menghasilkan satu transisi. | P0 |
| PY-5 | Payment gateway (Midtrans/Xendit, QRIS/VA) dengan webhook idempoten dan verifikasi signature. | P1 |

### 5.5 Tracking dan Estimasi

| ID | Requirement | Prio |
| --- | --- | --- |
| TR-1 | Halaman tracking buyer: timeline dari `order_events` (append-only), status saat ini, estimasi tiba. | P0 |
| TR-2 | Estimasi ditampilkan sebagai **rentang** (`eta_min`..`eta_max`) di level trip, bukan satu tanggal. Setiap perubahan estimasi dicatat dan terlihat di timeline. | P0 |
| TR-3 | Status per item di order (dibeli, kosong, diganti) terlihat oleh buyer. | P0 |
| TR-4 | Notifikasi perubahan status: tautan `wa.me` siap-pakai untuk admin (MVP), email via Resend. | P1 |
| TR-5 | WhatsApp Business API otomatis. | P2 |
| TR-6 | Realtime update halaman tracking via Supabase Realtime. MVP cukup revalidate saat fokus halaman. | P2 |

### 5.6 Admin

| ID | Requirement | Prio |
| --- | --- | --- |
| AD-1 | CRUD item: multi-foto (drag reorder), varian, harga asal + mata uang, kuota, negara, kota, trip. Validasi Zod di server. | P0 |
| AD-2 | Toggle aktif/nonaktif cepat dari tabel (satu klik, optimistic UI). Nonaktif tidak memengaruhi order yang sudah ada. | P0 |
| AD-3 | Bulk action: aktif/nonaktifkan banyak item, pindah trip, ubah kuota. | P0 |
| AD-4 | CRUD trip: lokasi, cutoff, ETA range, kurs, status. | P0 |
| AD-5 | **Shopping List**: agregasi `order_items` per item (dan varian) untuk satu trip, hanya dari order berstatus `PAID`. Menampilkan total qty yang harus dibeli, centang per item, input qty aktual dan harga aktual. | P0 |
| AD-6 | Alokasi kekurangan: jika qty aktual < total pesanan, sistem mengusulkan alokasi (default FIFO berdasar `paid_at`), admin bisa override. Order terdampak ditandai `unavailable` pada baris tersebut dan memicu penyesuaian total/refund manual. | P0 |
| AD-7 | Daftar order dengan filter status/trip/tanggal, update status massal, input resi. | P0 |
| AD-8 | Audit log semua aksi admin (siapa, apa, sebelum/sesudah). | P0 |
| AD-9 | Impor item dari CSV, duplikasi item/trip sebelumnya. | P1 |
| AD-10 | Dashboard ringkas: order menunggu konfirmasi, nilai trip, item hampir habis. | P1 |

### 5.7 Pengiriman, Ongkir, dan Serah Terima

Ongkir domestik baru diketahui setelah barang tiba, jadi dibayar terpisah dari barang. Ini membuat satu order punya dua pembayaran.

| ID | Requirement | Prio |
| --- | --- | --- |
| SH-1 | Total checkout hanya barang + fee jastip. Ongkir domestik tidak termasuk dan ditulis jelas di halaman checkout ("ongkir dihitung setelah barang tiba"). | P0 |
| SH-2 | Metode serah terima per order: `courier` (kurir + resi), `local_courier` (Gojek/Grab, biaya diinput manual), `pickup`, atau `cod`. Buyer memilih preferensi saat checkout, admin bisa mengubahnya. | P0 |
| SH-3 | Saat order `ARRIVED`, admin menginput ongkir manual (nominal + catatan). Order masuk `AWAITING_SHIPPING_PAYMENT`, buyer membayar ongkir lewat alur payment yang sama (`payments.type = shipping`) dan admin mengonfirmasi. | P0 |
| SH-4 | Pickup: ongkir nol, order langsung `READY_TO_HANDOVER`. | P0 |
| SH-5 | COD ditunda ke P2 karena bertentangan dengan aturan lunas sebelum kirim. Jika dibuka nanti, hanya untuk ongkir: barang tetap lunas di muka dan ongkir ditagih saat serah terima. Admin menandai "COD diterima" beserta nominal. | P2 |
| SH-6 | Gabung kirim: beberapa order buyer yang sama dan tiba bersamaan dikirim dalam satu paket dengan satu ongkir. | P1 |
| SH-7 | Integrasi tarif kurir (Biteship/RajaOngkir). | P2 |

Trade-off: bayar dua kali menaikkan drop-off di akhir alur. Mitigasi: notifikasi saat ongkir diinput dan batas waktu bayar ongkir (barang ditahan, bukan dibatalkan). Alternatif estimasi ongkir di muka lalu koreksi selisih lebih ramah buyer, tapi menambah kompleksitas rekonsiliasi, jadi ditunda.

### 5.8 Pembatalan, Klaim, dan Refund

Aturan produk:

- Sebelum bayar, buyer bebas membatalkan.
- Setelah `PAID`, buyer tidak bisa membatalkan sendiri. Buyer mengajukan permintaan pembatalan, admin memutuskan. Jika barang belum dibeli, permintaan bisa disetujui dengan potongan komisi (default 5% dari nilai baris, hanya untuk barang di atas Rp100.000; persentase dan ambang bisa diatur). Jika sudah dibeli, default ditolak.
- Syarat dan ketentuan (termasuk aturan potongan ini) wajib disetujui saat checkout dan versinya disimpan di order.
- Klaim kondisi barang (rusak, salah, kurang) hanya terbuka setelah `DELIVERED`, dalam jendela klaim (default 2x24 jam, bisa diatur), dengan foto dan video sebagai bukti.
- Baris `unavailable` (gagal dibeli oleh admin) dikembalikan penuh karena tidak ada barang yang dikirim. Ini asumsi, mohon dikoreksi jika berbeda.

| ID | Requirement | Prio |
| --- | --- | --- |
| RF-1 | Tabel `order_requests` untuk dua tipe: permintaan pembatalan dan klaim, masing-masing dengan status, alasan, keputusan, dan pelaku. | P0 |
| RF-2 | Permintaan pembatalan setelah `PAID`: admin setujui atau tolak. Jika disetujui, refund = jumlah dibayar dikurangi komisi, kuota baris yang belum dibeli dikembalikan, dan semuanya tercatat di timeline. | P0 |
| RF-3 | Klaim hanya bisa dibuat setelah `DELIVERED` dan sebelum jendela klaim habis. Form: jenis masalah, baris item terkait, deskripsi. Satu klaim aktif per baris. | P0 |
| RF-4 | Bukti: 1 sampai 5 foto dan 1 video (default maks 50 MB), diunggah langsung ke bucket private `claim-evidence` lewat signed upload (video besar: resumable upload). Validasi tipe dan ukuran di server. | P0 |
| RF-5 | Admin meninjau bukti lalu memutuskan: refund penuh, refund sebagian, atau tolak (alasan wajib). Refund dieksekusi manual via transfer, admin mengunggah bukti transfer ke `refunds`. Nilai refund tidak boleh melebihi nilai baris. | P0 |
| RF-6 | Order otomatis `COMPLETED` setelah jendela klaim lewat tanpa klaim (job idempoten). | P0 |
| RF-7 | Refund otomatis lewat payment gateway. | P2 |

Edge case: klaim palsu atau bukti reuse ditekan dengan jendela pendek dan metadata bukti (waktu unggah, ukuran, hash). Siapa pun yang membuka bukti, admin atau buyer, tercatat di audit log karena video bisa memuat data pribadi.

Jendela klaim dimulai saat admin menandai order `DELIVERED` dengan bukti serah terima (foto, resi berstatus terkirim, atau tangkapan layar Gojek/Grab). Barang tidak dikirim sebelum semua pembayaran lunas, jadi status pembayaran tidak ambigu saat klaim dibuka.

### 5.9 Kuitansi Digital dan Kredit Buyer

Syarat kirim: barang dan ongkir harus lunas dulu. Kuitansi digital dan tombol kirim ke WhatsApp membuat bukti pembayaran mudah dibagikan ke buyer.

| ID | Requirement | Prio |
| --- | --- | --- |
| RC-1 | Guard di `transitionOrder`: `READY_TO_HANDOVER` hanya boleh jika total pembayaran berstatus confirmed (barang + ongkir) sama dengan total tagihan order. Override hanya oleh admin dengan alasan dan audit log. | P0 |
| RC-2 | Setiap pembayaran yang dikonfirmasi menerbitkan kuitansi digital bernomor urut (`receipt_no`), dirender dari snapshot order: kode order, rincian barang, fee, ongkir, kode unik, metode, waktu konfirmasi. | P0 |
| RC-3 | Kuitansi tampil di halaman order buyer dan bisa dicetak atau disimpan sebagai PDF (print CSS atau react-pdf; hindari headless Chrome di Vercel Functions). | P0 |
| RC-4 | Tombol admin "Kirim ke WhatsApp": membuka `wa.me/<nomor>?text=` berisi ringkasan nominal dan tautan kuitansi. Pengiriman otomatis lewat WhatsApp Business API ada di P2. | P0 |
| RC-5 | Tautan kuitansi yang dibagikan memakai token acak 128-bit (disimpan sebagai hash), berkedaluwarsa, dan bisa dicabut. Kode order tidak boleh menjadi kunci akses. | P0 |
| CR-1 | Kredit buyer: `credit_ledger` append-only (arah, jumlah, referensi order/refund, alasan, pelaku). Saldo di tabel `credit_accounts` diperbarui atomik bersama ledger dan tidak boleh negatif. | P1 |
| CR-2 | Refund default selalu ke rekening buyer. Kredit hanya dipakai jika buyer setuju (dicatat di `refunds.destination`), misalnya untuk kasus barang `unavailable` yang ingin disimpan untuk trip berikutnya. | P1 |
| CR-3 | Kredit bisa dipakai di checkout sebagai metode bayar penuh atau parsial (`payments.method = credit`). Debit memakai `UPDATE credit_accounts SET balance = balance - :x WHERE user_id = :u AND balance >= :x` dalam transaksi checkout yang sama. | P1 |
| CR-4 | Admin melihat saldo dan riwayat kredit, bisa menyesuaikan manual dengan alasan wajib. Pencairan kredit ke tunai diproses sebagai refund biasa. | P1 |
| CR-5 | Kedaluwarsa kredit (opsional, default tanpa kedaluwarsa). | P2 |

Kuitansi tidak boleh diedit setelah terbit. Koreksi dilakukan dengan membatalkan (void) lalu menerbitkan kuitansi baru yang merujuk yang lama.

Data rekening untuk refund diminta saat refund diproses, bukan disimpan permanen di profil. Nomor rekening disimpan terenkripsi (Supabase Vault atau enkripsi di aplikasi) dan di-mask atau dihapus setelah refund selesai, karena itu data keuangan pribadi.

## 6. State Machine Order

```
PENDING_PAYMENT -> PAYMENT_SUBMITTED -> PAID -> PURCHASING -> IN_TRANSIT -> ARRIVED

ARRIVED -> AWAITING_SHIPPING_PAYMENT -> READY_TO_HANDOVER -> SHIPPED -> DELIVERED -> COMPLETED
   (pickup / local courier tanpa ongkir resmi: ARRIVED -> READY_TO_HANDOVER)

PENDING_PAYMENT -> EXPIRED | CANCELLED (oleh buyer, sebelum bayar)
PAYMENT_SUBMITTED -> PENDING_PAYMENT (bukti ditolak)
PAID | PURCHASING -> CANCELLED -> REFUND_PENDING -> REFUNDED
   (hanya lewat order_requests pembatalan yang disetujui admin)
DELIVERED -> klaim berjalan di order_requests; status order tetap DELIVERED sampai
   jendela klaim habis atau klaim selesai, lalu COMPLETED
```

Aturan:

- Transisi hanya lewat satu fungsi server (`transitionOrder`) yang memvalidasi graf di atas dan menulis `order_events` dalam transaksi yang sama.
- Update memakai guard `WHERE status = :expected` sehingga dua aktor yang bersaing tidak menimpa satu sama lain (0 row affected = konflik, tampilkan pesan).
- Status **per item** (`pending`, `purchased`, `unavailable`, `substituted`) disimpan di `order_items`. Status order level `PURCHASING` -> `IN_TRANSIT` baru boleh jika semua baris resolved (purchased atau unavailable).
- Status trip (`draft`, `open`, `closed`, `purchasing`, `in_transit`, `arrived`, `completed`) menggerakkan status order secara massal, tapi tiap order tetap menulis event sendiri.

## 7. Model Data (Drizzle, Postgres)

Uang: IDR disimpan `bigint` (rupiah utuh), mata uang asing `numeric(14,2)`. Jangan pakai `float`. Pembulatan dilakukan satu kali, di satu fungsi pricing.

| Tabel | Kolom kunci |
| --- | --- |
| `profiles` | `id` (FK auth.users), `name`, `phone`, `role` (enum), `created_at` |
| `addresses` | `user_id`, `label`, `recipient`, `phone`, `line`, `city`, `province`, `postal_code`, `is_default` |
| `locations` | `id`, `country_code` (ISO-2), `city` nullable, unique `(country_code, coalesce(city,''))`. Dinormalisasi agar "Tokyo"/"tokyo" tidak jadi dua facet. |
| `trips` | `id`, `title`, `location_id`, `status`, `order_cutoff_at`, `depart_at`, `eta_min`, `eta_max`, `fx_rate`, `fx_currency` |
| `items` | `id`, `slug`, `trip_id` nullable, `location_id`, `availability_type`, `name`, `description`, `currency`, `price_foreign`, `fee_type`, `fee_value`, `quota` nullable, `reserved_qty`, `is_active`, `deleted_at` |
| `item_variants` | `item_id`, `label`, `sku`, `price_foreign` nullable (override), `quota`, `reserved_qty`, `is_active` |
| `item_images` | `item_id`, `storage_path`, `position`, `alt` |
| `cart_items` | `user_id`, `item_id`, `variant_id`, `qty`, unique `(user_id,item_id,variant_id)` |
| `orders` | `id`, `code` (human-readable, unik), `user_id`, `trip_id`, `status`, `subtotal`, `fee_total`, `shipping`, `unique_code`, `total`, `address_snapshot` jsonb, `expires_at`, `paid_at`, `version` |
| `order_items` | `order_id`, `item_id`, `variant_id`, `name_snapshot`, `unit_price_idr`, `price_foreign_snapshot`, `fx_rate_snapshot`, `qty`, `fulfillment_status`, `purchased_qty`, `actual_price_foreign` |
| `payments` | `order_id`, `method`, `amount`, `proof_path`, `status`, `reject_reason`, `confirmed_by`, `confirmed_at`, `provider_ref` unique nullable |
| `order_events` | `order_id`, `type`, `from_status`, `to_status`, `actor_id`, `meta` jsonb, `created_at` (append-only) |
| `shipments` | `order_id`, `courier`, `tracking_no`, `shipped_at`, `delivered_at` |
| `audit_logs` | `actor_id`, `entity`, `entity_id`, `action`, `diff` jsonb, `created_at` |

Perubahan skema hasil keputusan produk (menggantikan baris terkait di atas):

| Tabel | Perubahan |
| --- | --- |
| `items` | `trip_id` NOT NULL di MVP. `availability_type` hanya `preorder`. `fee_type` dan `fee_value` nullable: kosong berarti memakai `settings.default_fee_pct`. |
| `settings` | Key-value: `default_fee_pct`, `cancellation_fee_pct`, cancellation\_fee\_threshold\_idr, `claim_window_hours`, `payment_expiry_hours`, `shipping_payment_deadline_hours`. |
| `payments` | Tambah `type` (items atau shipping). |
| `orders` | Tambah `shipping_cost` nullable, `handover_method`, `tnc_version`, `completed_at`. |
| `shipments` | Tambah `method` (courier, local\_courier, pickup, cod), `shipping_cost`, `cost_note`. |
| `order_requests` | `order_id`, `order_item_id` nullable, `type` (cancel atau claim), `status`, `reason`, `decision`, `decided_by`, `refund_amount`, `deduction`, `created_at`. |
| `request_evidence` | `request_id`, `storage_path`, `kind` (photo atau video), `mime`, `size_bytes`, `sha256`. |
| `refunds` | `order_id`, `request_id` nullable, `amount`, `proof_path`, `status`, `executed_by`, `executed_at`. |

Fee dihitung oleh satu fungsi murni (`computeLine(item, trip, settings)`), hasilnya di-snapshot ke `order_items`. Mengubah default fee atau menambah tipe flat/tier nanti tidak menyentuh order lama.

Tambahan skema untuk kuitansi dan kredit:

| Tabel | Kolom |
| --- | --- |
| `receipts` | `payment_id` unik, `receipt_no` unik berurutan, `share_token_hash`, `expires_at`, `revoked_at`, `voided_at`, `replaces_id` nullable |
| `credit_accounts` | `user_id`, `balance` bigint dengan CHECK `balance >= 0` |
| `credit_ledger` | `user_id`, `direction` (credit atau debit), `amount`, `ref_type`, `ref_id`, `reason`, `created_by`, `created_at` |
| `refunds` | tambah `destination` (bank atau credit), `account_enc` nullable (terenkripsi, dihapus setelah selesai) |
| `payments` | `method` bertambah nilai `credit` |

Indeks minimum: `items (is_active, location_id, created_at desc)` partial `WHERE deleted_at IS NULL`, `items (trip_id)`, `orders (user_id, created_at desc)`, `orders (trip_id, status)`, `order_items (order_id)`, `order_events (order_id, created_at)`, trigram index untuk pencarian nama.

Soft delete (`deleted_at`) untuk item dan trip karena order historis mereferensikannya. Snapshot di `order_items` membuat edit/nonaktif item aman bagi order lama.

## 8. Arsitektur

**Runtime**: Next.js App Router di Vercel. Bagian publik (etalase) memakai caching dengan tag (`revalidateTag` dipanggil saat admin mengubah item/trip) supaya listing tidak menghantam DB di setiap request. Query berfilter di-cache per kombinasi filter yang dinormalisasi. Bagian buyer dan admin dinamis (per-user, tanpa cache publik).

**Mutasi**: Server Actions atau Route Handlers, semuanya melewati satu *Data Access Layer* yang melakukan authN, authZ (role + ownership), validasi Zod, lalu transaksi Drizzle. Tidak ada query langsung dari komponen UI.

**Drizzle + Supabase di serverless** (sumber insiden yang umum):

- Koneksi lewat pooler Supavisor mode transaction (port 6543) dengan `prepare: false` pada driver `postgres`. Koneksi direct dipakai hanya untuk migrasi (`drizzle-kit`).
- Pool size per instance kecil (1 sampai 3). Fluid compute atau banyak instance bisa menghabiskan koneksi dengan cepat.
- **Region**: set function region Vercel ke `sin1` (Singapore) dan project Supabase di `ap-southeast-1`. Default Vercel (iad1) menambah ratusan ms per query untuk pengguna Indonesia.

**Authorization dan RLS**: Drizzle terhubung sebagai role Postgres yang melewati RLS, jadi RLS bukan lapisan utama di sini. Keputusan: otorisasi utama di DAL, RLS tetap diaktifkan di semua tabel dengan default deny untuk `anon`/`authenticated` sebagai defense-in-depth (jika anon key bocor atau seseorang memakai Supabase client langsung, tidak ada data yang terbaca). Supabase JS client dipakai hanya untuk Auth dan Storage. Peran admin disimpan di `app_metadata` (bukan `user_metadata`, yang bisa diubah user sendiri) dan dicek ulang dari `profiles.role` untuk aksi sensitif.

**Storage**: bucket `item-images` publik (dilayani via CDN, `next/image` dengan `remotePatterns`), bucket `payment-proofs` private. Upload memakai signed upload URL dari client langsung ke Storage karena body request Vercel Functions dibatasi sekitar 4,5 MB. Verifikasi MIME dan ukuran di sisi server setelah upload (jangan percaya ekstensi), dan hapus objek yatim lewat job periodik.

**Job terjadwal**: expire order, rilis kuota, pengingat bayar. Pakai `pg_cron` di Supabase (lebih dekat ke data, tanpa cold start) atau Vercel Cron memanggil endpoint terproteksi. Job harus idempoten.

**Migrasi**: `drizzle-kit generate` + review SQL, dijalankan di CI sebelum deploy. Hindari `push` ke produksi. Lingkungan terpisah: local (Supabase CLI), preview (branch DB), production.

## 9. Konkurensi dan Konsistensi

**Reservasi kuota** harus atomik dalam satu statement, bukan read-then-write:

```sql
UPDATE items
SET reserved_qty = reserved_qty + :qty
WHERE id = :id
  AND is_active
  AND deleted_at IS NULL
  AND (quota IS NULL OR quota - reserved_qty >= :qty)
RETURNING id;
```

Satu transaksi checkout melakukan reservasi untuk semua baris. Jika salah satu gagal (0 row), seluruh transaksi di-rollback dan UI menampilkan item mana yang habis. Urutkan baris berdasarkan `item_id` saat locking untuk menghindari deadlock antar checkout paralel. Pelepasan kuota (expire/cancel) juga satu statement dan dijaga oleh perubahan status order supaya tidak terjadi double release.

**Kapan kuota dipesan?** Opsi A: saat order dibuat (aman dari oversell, tapi user nakal bisa menahan kuota tanpa bayar; mitigasi lewat expiry singkat dan batas order pending per user). Opsi B: saat pembayaran dikonfirmasi (tidak ada penahanan, tapi bisa oversell dan harus refund). Rekomendasi: A dengan expiry 24 jam.

**Konfirmasi pembayaran** dan semua transisi status memakai guard status + `order_events` dalam satu transaksi. Webhook payment gateway (P1) memakai `provider_ref` unik sebagai kunci idempotensi.

**Harga dan kurs** dikunci saat checkout. Perubahan kurs trip setelah itu tidak mengubah order yang sudah ada.

## 10. Keamanan dan Privasi

- IDOR: setiap query order/payment/alamat memfilter `user_id` dari sesi server, bukan dari parameter request. Kode order yang mudah ditebak tidak boleh menjadi satu-satunya kontrol akses.
- `SUPABASE_SERVICE_ROLE_KEY` hanya di server, tidak pernah di variabel `NEXT_PUBLIC_*`.
- Rate limiting (Upstash Ratelimit atau Vercel Firewall) pada login, register, upload, checkout. Turnstile/hCaptcha pada registrasi.
- Upload: batasi tipe dan ukuran, nama file di-generate server (UUID), tidak pernah memakai nama dari client untuk path.
- Server Actions punya proteksi origin bawaan, tapi tetap validasi input dengan Zod pada setiap action dan perlakukan semuanya sebagai endpoint publik.
- Audit log untuk aksi admin, termasuk konfirmasi pembayaran, perubahan harga/kuota, dan akses bukti bayar.
- Data pribadi (nama, telepon, alamat, bukti bayar) tunduk pada UU PDP: kebijakan privasi, retensi bukti bayar yang jelas, dan jalur hapus akun.
- 2FA untuk akun admin (Supabase MFA TOTP).

## 11. Non-Functional

| Area | Target |
| --- | --- |
| Performa | LCP < 2,5 s pada 4G mid-range Android untuk listing dan detail. Gambar via `next/image`, ukuran responsif, lazy-load, placeholder blur. |
| Ketersediaan | Etalase tetap tampil dari cache jika DB lambat (stale-while-revalidate). Checkout boleh degrade. |
| Skala awal | Ratusan item, ribuan order per bulan. Tidak perlu arsitektur terdistribusi, cukup Postgres yang diindeks dengan benar. |
| Aksesibilitas | WCAG AA dasar, target sentuh besar, tampilan nyaman satu tangan. |
| Observability | Sentry (error), log terstruktur dengan `order_id`, alert untuk kegagalan job expiry dan upload. |
| Backup | Supabase PITR (plan berbayar) dan uji restore berkala. |
| i18n | Bahasa Indonesia sebagai default, struktur siap untuk Inggris. |

## 12. Failure Modes dan Risiko

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Supabase Free menjeda project yang tidak aktif | Etalase mati total | Plan Pro untuk produksi, health check |
| Vercel Hobby tidak untuk penggunaan komersial | Pelanggaran ToS, bisa diblokir | Plan Pro sejak go-live |
| Habis koneksi DB di serverless | Error 500 saat trafik naik | Pooler transaction mode, pool kecil, `prepare: false` |
| Oversell kuota | Refund, reputasi rusak | Reservasi atomik, expiry order, uji concurrency |
| Admin salah konfirmasi / double konfirmasi | Order paid tanpa uang masuk | Guard status, audit log, kode unik, tampilkan nominal dan bukti berdampingan |
| Kurs berubah ekstrem antara order dan belanja | Margin hilang | Kurs dikunci per trip, fee buffer kurs, cutoff pendek |
| Barang kosong/harga berubah saat dibeli | Konflik dengan buyer | Alokasi kekurangan (AD-6), status `unavailable`, kebijakan refund tertulis |
| Bukti bayar palsu atau diedit | Kerugian finansial | Cocokkan mutasi rekening manual (kode unik), payment gateway pada P1 |
| Bocor bukti bayar/alamat | Pelanggaran privasi | Bucket private, signed URL singkat, uji IDOR |
| Cache etalase stale setelah admin nonaktifkan item | Buyer memesan item tidak tersedia | Revalidasi by tag + cek ulang di cart dan checkout (cache bukan sumber kebenaran) |
| Satu admin sebagai single point of failure | Proses macet | Role `staff`, dokumentasi alur, audit log |

## 13. Metrik Keberhasilan

- Konversi: guest -> register -> checkout -> bayar.
- Waktu median dari bukti bayar diunggah ke konfirmasi admin.
- Persentase order dengan item `unavailable`.
- Jumlah order expired karena tidak dibayar.
- Jumlah pertanyaan "barang saya sampai mana" via chat (harus turun setelah tracking live).
- LCP p75 etalase dan error rate checkout.

## 14. Roadmap Indikatif

| Fase | Isi | Estimasi kasar |
| --- | --- | --- |
| 0. Fondasi | Repo, CI, Supabase (local+prod), skema Drizzle, auth, layout, DAL, RLS deny-all | 1 minggu |
| 1. Etalase + Admin item | ST-1..5, AD-1..4, upload gambar, caching/revalidate | 1,5 minggu |
| 2. Cart + Checkout + Pembayaran | AU-2..4, CO-1..6, PY-1..4, job expiry | 1,5 minggu |
| 3. Fulfillment + Tracking | AD-5..8, state machine, TR-1..3, pengiriman/ongkir (SH-1..5), pembatalan/klaim/refund (RF-1..6), kuitansi dan guard lunas-sebelum-kirim (RC-1..5) | 1,5 minggu |
| 4. Hardening | Uji concurrency, IDOR, rate limit, Sentry, MFA admin, UAT dengan data nyata | 1 minggu |
| P1 | Payment gateway, notifikasi WA/email, import CSV, dashboard, kredit buyer (CR-1..4) | Setelah MVP |

Estimasi untuk satu developer penuh waktu, hanya sebagai patokan perencanaan.

## 15. Keputusan Produk

Sepuluh keputusan sudah diambil. Dua hal di bawah tabel perlu konfirmasi, defaultnya sudah dipasang di PRD.

| # | Topik | Keputusan |
| --- | --- | --- |
| 1 | Reservasi kuota | Saat order dibuat, expiry 24 jam |
| 2 | Ongkir domestik | Input manual oleh admin setelah barang tiba, dibayar terpisah (5.7) |
| 3 | Fee jastip | Persentase per item dengan default global yang bisa diubah. Flat atau tier ditunda ke P2 |
| 4 | Refund | Klaim setelah `DELIVERED` dengan foto dan video. Baris `unavailable` direfund penuh (asumsi) |
| 5 | Tipe ketersediaan | Pre-order per trip saja. Ready stock P2 |
| 6 | Pembatalan setelah `PAID` | Tidak bisa langsung. Diajukan ke admin, refund dipotong komisi |
| 7 | Serah terima | Kurir, Gojek/Grab (biaya manual), dan pickup. COD ditunda ke P2 |
| 8 | Potongan pembatalan | 5% dari nilai baris, hanya untuk barang di atas Rp100.000. Persentase dan ambang bisa diatur |
| 9 | Syarat kirim | Barang dan ongkir lunas dulu baru dikirim. Kuitansi digital dan kirim ringkasan ke WhatsApp (5.9) |
| 10 | Tujuan refund | Selalu ke rekening buyer. Fitur kredit buyer tetap dibangun (P1) untuk kasus khusus, hanya atas persetujuan buyer |

Perlu konfirmasi:

1. Pembatalan untuk barang di bawah Rp100.000: default tanpa potongan. Setuju, atau pakai potongan flat kecil?
2. Penentuan "diterima": default admin menandai `DELIVERED` dengan bukti serah terima dan jendela klaim mulai saat itu, tanpa menunggu konfirmasi buyer. Cukup, atau buyer perlu tombol "saya sudah terima"?
