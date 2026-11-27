"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  Home,
  Info,
  Landmark,
  LockKeyhole,
  MapPin,
  PackageCheck,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  Zap,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatIDR, formatForeign, isoAddHours } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProofUpload, type ProofFile } from "@/components/proof-upload";
import { Countdown } from "@/components/countdown";
import { CopyButton, cn } from "@/components/ui";
import type { Address, HandoverMethod } from "@/lib/types";

function previewCode(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(index);
    hash |= 0;
  }
  return 100 + (Math.abs(hash) % 900);
}

const HANDOVER: Array<{ id: HandoverMethod; title: string; description: string; icon: typeof Truck; note: string }> = [
  {
    id: "courier",
    title: "Kurir Reguler",
    description: "JNE / SiCepat Rekomendasi",
    icon: Truck,
    note: "Ongkir dihitung setelah barang tiba",
  },
  {
    id: "local_courier",
    title: "Instant / Same-Day",
    description: "Gojek / Grab saat tiba",
    icon: Zap,
    note: "Biaya diinput manual oleh admin",
  },
  {
    id: "pickup",
    title: "Self-Pickup Hub",
    description: "Hub Senopati Jakarta (Gratis)",
    icon: Store,
    note: "Tanpa ongkir domestik",
  },
];

export default function CheckoutPage() {
  const router = useRouter();
  const {
    state,
    user,
    cartLines,
    cartIssues,
    setCartOpen,
    openAuth,
    createOrders,
    notify,
    hydrated,
  } = useJastip();

  const [address, setAddress] = useState<Address | null>(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [handover, setHandover] = useState<HandoverMethod>("courier");
  const [proof, setProof] = useState<ProofFile | null>(null);
  const [bank, setBank] = useState("BCA");
  const [sender, setSender] = useState("");
  const [transferTime, setTransferTime] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expiresPreview, setExpiresPreview] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setAddress(state.addresses[user.id] ?? null);
      setSender((current) => current || user.name);
    }
    setExpiresPreview(isoAddHours(24));
  }, [user, state.addresses]);

  const groups = useMemo(() => {
    const map = new Map<
      string,
      Array<{ line: (typeof cartLines)[number]["line"]; item: (typeof cartLines)[number]["item"]; variantLabel?: string; unitPrice: number; lineTotal: number }>
    >();
    for (const entry of cartLines) {
      const group = map.get(entry.item.tripId) ?? [];
      group.push(entry);
      map.set(entry.item.tripId, group);
    }
    return Array.from(map.entries()).map(([tripId, entries]) => {
      const trip = state.trips.find((current) => current.id === tripId)!;
      const subtotal = entries.reduce((sum, entry) => sum + entry.lineTotal, 0);
      const fee = Math.round((subtotal * state.settings.defaultFeePct) / 100);
      const seed = entries
        .map((entry) => `${entry.item.id}:${entry.line.qty}`)
        .sort()
        .join("|");
      const uniqueCode = previewCode(seed + tripId);
      return { trip, entries, subtotal, fee, uniqueCode, total: subtotal + fee + uniqueCode };
    });
  }, [cartLines, state.trips, state.settings.defaultFeePct]);

  const uniqueCodes = useMemo(
    () => Object.fromEntries(groups.map((group) => [group.trip.id, group.uniqueCode])),
    [groups],
  );
  const grandTotal = groups.reduce((sum, group) => sum + group.total, 0);
  const singleTrip = groups.length === 1;

  if (hydrated && !user) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[62vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <LockKeyhole className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Masuk untuk melanjutkan checkout</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-faint">
            Keranjang tersimpan di sesi demo. Setelah masuk, item yang tadi dipilih tetap ada dan checkout bisa
            dilanjutkan.
          </p>
          <button
            type="button"
            onClick={openAuth}
            className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white"
          >
            Masuk / Daftar
          </button>
        </main>
        <SiteFooter />
      </>
    );
  }

  if (hydrated && cartLines.length === 0) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[62vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-mid text-ink-faint">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Keranjang masih kosong</h1>
          <p className="mt-2 text-sm text-ink-faint">Pilih barang pre-order dulu, lalu kembali ke halaman checkout.</p>
          <Link href="/" className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
            Kembali ke Etalase
          </Link>
        </main>
        <SiteFooter />
      </>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (cartIssues.length > 0) {
      notify("Ada item yang perlu diperbarui.", "Buka keranjang dan hapus/ubah item yang tidak tersedia.");
      return;
    }
    if (!agreed) {
      notify("Setujui Syarat & Ketentuan dulu.", "T&C version disimpan di snapshot order.");
      return;
    }
    if (!address) {
      notify("Alamat pengiriman belum lengkap.");
      return;
    }
    setSubmitting(true);
    const codes = createOrders({
      address,
      handover,
      uniqueCodes,
      proof: singleTrip && proof ? { url: proof.url, name: proof.name } : undefined,
      bank,
      sender,
      transferTime,
    });
    setSubmitting(false);
    if (codes.length === 0) {
      notify("Checkout gagal. Coba lagi.");
      return;
    }
    if (codes.length === 1) {
      notify(
        singleTrip && proof ? "Pesanan dibuat & bukti terkirim." : "Pesanan berhasil dibuat.",
        singleTrip && proof
          ? "Admin akan memverifikasi pembayaran. Pantau status di halaman tracking."
          : "Upload bukti pembayaran di halaman tracking untuk mempercepat proses.",
      );
      router.push(`/orders/${codes[0]}`);
    } else {
      notify(`${codes.length} pesanan dibuat.`, "Keranjang berisi item dari beberapa trip, sehingga dipecah per trip sesuai PRD.");
      router.push(`/orders?created=${codes.join(",")}`);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-line bg-card px-4 py-3 shadow-card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                Checkout Multi-Trip {groups.length > 1 ? `· ${groups.length} order` : "· 1 order"}
              </p>
              <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">Instruksi Pembayaran &amp; Verifikasi Transfer</h1>
            </div>
            <div className="flex items-center gap-1.5 text-[9.5px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-brand">
                <Check className="h-3 w-3" /> 1. Validasi Bagasi
              </span>
              <ChevronRight className="h-3 w-3 text-ink-muted" />
              <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-white">
                2. Transfer &amp; Unggah
              </span>
              <ChevronRight className="hidden h-3 w-3 text-ink-muted sm:block" />
              <span className="hidden items-center gap-1 rounded-full bg-surface-mid px-2.5 py-1 text-ink-faint sm:inline-flex">
                3. Sortir &amp; Kirim
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-[10.5px] leading-relaxed text-amber-900/85">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <p>
            <strong className="font-bold text-amber-900">Kebijakan Pemisahan Transaksi (Multi-Trip Segregation).</strong>{" "}
            Keranjangmu berisi {groups.length} trip. Setiap trip menghasilkan kode order dan nomor transfer sendiri
            beserta kode unik 3 digit. Total transfer di panel kanan menjumlahkan semua tagihan; gunakan rincian per
            order di kiri saat mengunggah bukti.
          </p>
        </div>

        {cartIssues.length > 0 && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-rose-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Checkout diblokir sampai keranjang diperbaiki
            </p>
            <ul className="mt-1 space-y-0.5 text-[9.5px] leading-relaxed text-rose-900/75">
              {cartIssues.map((issue) => (
                <li key={issue.key}>• {issue.itemName}: {issue.message}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="mt-2 rounded-lg border border-rose-200 bg-card px-2.5 py-1.5 text-[9px] font-bold text-rose-700 hover:border-rose-300"
            >
              Buka keranjang
            </button>
          </div>
        )}

        <form onSubmit={submit} className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            {groups.map((group, groupIndex) => (
              <div key={group.trip.id} className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-lg">
                      {group.trip.flag}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[13px] font-extrabold text-ink">{group.trip.title}</h2>
                        <span className="rounded-full bg-surface-mid px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-ink-faint">
                          {group.trip.batch}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9.5px] text-ink-faint">
                        Order {groupIndex + 1} dari {groups.length} · {group.entries.length} SKU ·{" "}
                        {group.entries.reduce((sum, entry) => sum + entry.line.qty, 0)} pcs
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[8.5px] font-bold uppercase tracking-wider text-amber-700">
                    <Clock3 className="h-2.5 w-2.5" /> Reservasi 24 jam
                  </span>
                </div>

                <div className="space-y-2.5 px-4 py-3">
                  {group.entries.map((entry) => (
                    <div key={`${entry.item.id}-${entry.line.variantId}`} className="flex items-center gap-3 rounded-xl bg-surface-low/60 p-2.5">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-line">
                        <Image src={entry.item.image} alt={entry.item.name} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[11px] font-bold text-ink">{entry.item.name}</p>
                        <p className="mt-0.5 text-[9px] text-ink-faint">
                          {entry.variantLabel} · {entry.line.qty} pcs · {formatForeign(entry.item.priceForeign, entry.item.currency)}
                        </p>
                      </div>
                      <p className="tnum shrink-0 text-[11.5px] font-extrabold text-ink">{formatIDR(entry.lineTotal)}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-dashed border-line px-4 py-3">
                  <div className="space-y-1.5 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-ink-faint">Subtotal nilai barang</span>
                      <span className="tnum font-semibold text-ink">{formatIDR(group.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-faint">Handling fee jastip ({state.settings.defaultFeePct}%)</span>
                      <span className="tnum font-semibold text-ink">{formatIDR(group.fee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1 text-ink-faint">
                        Kode unik 3 digit <span className="rounded bg-surface-mid px-1 text-[8px]">CO-4</span>
                      </span>
                      <span className="tnum font-semibold text-brand">+{group.uniqueCode}</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-end justify-between rounded-xl bg-teal-50/70 px-3 py-2.5 ring-1 ring-teal-100">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-brand/70">Total tagihan jastip</p>
                      <p className="tnum text-xl font-extrabold text-brand">{formatIDR(group.total)}</p>
                    </div>
                    <p className="text-right text-[8.5px] leading-relaxed text-brand/70">
                      Transfer wajib persis
                      <br />
                      hingga 3 digit terakhir
                    </p>
                  </div>
                </div>
              </div>
            ))}

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[10px] leading-relaxed text-amber-900/85">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p>
                <strong className="font-bold">Ongkir domestik (JNE/J&amp;T/Gojek) TIDAK termasuk sekarang.</strong> Biaya
                riil paket akan ditimbang ulang di Sortir Hub Senopati Jakarta setelah koper traveler mendarat. Ongkir
                ditagih dan dibayar terpisah saat barang tiba (SH-3).
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink">
                    <MapPin className="h-4 w-4 text-brand" /> Alamat Snapshot &amp; Skema Penyerahan
                  </h2>
                  <p className="mt-0.5 text-[9.5px] text-ink-faint">Alamat dikunci sebagai snapshot saat order dibuat.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAddress((open) => !open)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[9.5px] font-semibold text-ink-soft hover:border-brand/40 hover:text-brand"
                >
                  <Pencil className="h-3 w-3" /> {editingAddress ? "Tutup" : "Ubah Snapshot"}
                </button>
              </div>

              <div className="px-4 py-3">
                {address && !editingAddress ? (
                  <div className="rounded-xl bg-surface-low/70 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11.5px] font-bold text-ink">{address.recipient}</p>
                      <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand">
                        Penerima Utama
                      </span>
                      <span className="text-[9.5px] font-medium text-ink-faint">{address.phone}</span>
                    </div>
                    <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-soft">
                      {address.line}, {address.city}, {address.province} {address.postalCode}
                    </p>
                    <p className="mt-1 text-[9px] text-ink-muted">Label: {address.label} · nomor dipakai hanya untuk koordinasi pengiriman</p>
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <CheckoutField label="Nama penerima" value={address?.recipient ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, recipient: value } : current))} />
                    <CheckoutField label="Nomor WhatsApp" value={address?.phone ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, phone: value } : current))} />
                    <CheckoutField label="Alamat lengkap" className="sm:col-span-2" value={address?.line ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, line: value } : current))} />
                    <CheckoutField label="Kota / Kecamatan" value={address?.city ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, city: value } : current))} />
                    <CheckoutField label="Provinsi" value={address?.province ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, province: value } : current))} />
                    <CheckoutField label="Kode pos" value={address?.postalCode ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, postalCode: value } : current))} />
                    <CheckoutField label="Label alamat" value={address?.label ?? ""} onChange={(value) => setAddress((current) => (current ? { ...current, label: value } : current))} />
                  </div>
                )}

                <p className="mt-4 text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                  Pilihan serah terima pasca-kedatangan di Jakarta
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {HANDOVER.map((method) => {
                    const active = handover === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setHandover(method.id)}
                        className={cn(
                          "relative rounded-xl border p-3 text-left transition",
                          active
                            ? "border-brand bg-brand text-white shadow-sm"
                            : "border-line bg-card text-ink hover:border-line-strong",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <method.icon className={cn("h-4 w-4", active ? "text-white" : "text-brand")} />
                          <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded-full border", active ? "border-white bg-white/20" : "border-line-strong")}>
                            {active && <Check className="h-2.5 w-2.5 text-white" />}
                          </span>
                        </div>
                        <p className="mt-2 text-[10.5px] font-bold">{method.title}</p>
                        <p className={cn("mt-0.5 text-[8.5px]", active ? "text-teal-50/80" : "text-ink-faint")}>
                          {method.description}
                        </p>
                        <p className={cn("mt-1 text-[8px]", active ? "text-teal-100/70" : "text-ink-muted")}>{method.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-3 lg:sticky lg:top-[92px] lg:self-start">
            <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line bg-surface-low/60 px-4 py-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Status Pembayaran</p>
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[8.5px] font-bolduppercase text-amber-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> PENDING_PAYMENT
                  </span>
                </div>
                <span className="text-right text-[8.5px] leading-tight text-ink-faint">
                  Reservasi kuota
                  <br />
                  24 jam
                </span>
              </div>

              {expiresPreview && (
                <div className="border-b border-line bg-surface-low/80 px-4 py-3">
                  <p className="mb-1.5 text-center text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    Batas waktu pelunasan batch
                  </p>
                  <Countdown target={expiresPreview} variant="payment" />
                  <p className="mt-1.5 text-center text-[8.5px] leading-relaxed text-ink-faint">
                    Slot bagasi dilepaskan otomatis bila tidak dibayar sebelum waktu berakhir.
                  </p>
                </div>
              )}

              <div className="px-4 py-3">
                <div className="rounded-xl bg-surface-low p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-brand">
                      <Landmark className="h-3.5 w-3.5" /> BANK CENTRAL ASIA
                    </span>
                    <span className="text-[8px] font-semibold text-ink-muted">a.n. PT TitipGo Solusi Global</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[8.5px] text-ink-faint">Nomor Rekening Virtual</p>
                      <p className="tnum text-sm font-extrabold tracking-wide text-ink">8820-1928-33</p>
                    </div>
                    <CopyButton value="8820192833" label="Salin No. Rek" />
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-2 border-t border-dashed border-line pt-2">
                    <div>
                      <p className="text-[8.5px] text-ink-faint">Jumlah transfer tepat</p>
                      <p className="tnum text-lg font-extrabold text-ink">{formatIDR(grandTotal)}</p>
                      {groups.length > 1 && (
                        <p className="mt-0.5 text-[8px] leading-relaxed text-ink-faint">
                          Total gabungan {groups.length} kode order. Rincian ada di kiri.
                        </p>
                      )}
                    </div>
                    <CopyButton value={String(grandTotal)} label="Salin Nominal" />
                  </div>
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold text-ink">
                    <PackageCheck className="h-3.5 w-3.5 text-brand" /> Upload Bukti Transfer
                  </p>
                  {singleTrip ? (
                    <ProofUpload value={proof} onChange={setProof} compact label="Upload tangkapan layar m-banking" />
                  ) : (
                    <div className="rounded-xl border border-line bg-surface-low px-3 py-3 text-[9.5px] leading-relaxed text-ink-faint">
                      Karena ada {groups.length} trip, bukti transfer diunggah terpisah di halaman tracking masing-masing
                      order agar nominal tiap kode unik cocok.
                    </div>
                  )}
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Nama pemilik rekening</label>
                      <div className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-2.5">
                        <UserRound className="h-3.5 w-3.5 text-ink-muted" />
                        <input value={sender} onChange={(event) => setSender(event.target.value)} className="w-full bg-transparent text-[10px] outline-none" placeholder="Nama pengirim" />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Waktu transfer</label>
                      <input
                        type="time"
                        value={transferTime}
                        onChange={(event) => setTransferTime(event.target.value)}
                        className="h-9 w-full rounded-lg border border-line px-2.5 text-[10px] outline-none"
                      />
                    </div>
                  </div>
                  <div className="mt-2">
                    <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Bank asal</label>
                    <select
                      value={bank}
                      onChange={(event) => setBank(event.target.value)}
                      className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none"
                    >
                      {["BCA", "Mandiri", "BNI", "BRI", "CIMB Niaga", "Permata", "Bank lain"].map((entry) => (
                        <option key={entry}>{entry}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg bg-surface-low px-3 py-2 text-[9px] leading-relaxed text-ink-faint">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-teal-700"
                  />
                  <span>
                    Saya menyetujui <strong className="font-semibold text-ink">Syarat &amp; Ketentuan TitipGo</strong>{" "}
                    (v1.2 · 26 Nov 2026), termasuk kebijakan potongan komisi 5% untuk pembatalan setelah barang dibeli
                    oleh traveler.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || cartIssues.length > 0}
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[12px] font-bold text-white shadow-sm transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.99]"
                >
                  <CreditCard className="h-4 w-4" />
                  {singleTrip && proof ? "Kirim Bukti & Buat Pesanan" : "Buat Pesanan Sekarang"}
                </button>
                <p className="mt-2 flex items-start justify-center gap-1 text-center text-[8.5px] leading-relaxed text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Escrow berlisensi resmi. Dana tidak
                  diteruskan ke traveler sebelum barang terverifikasi.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-card p-3.5 shadow-card">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-ink">
                <Info className="h-3.5 w-3.5 text-brand" /> Butuh bantuan?
              </p>
              <p className="mt-1 text-[9.5px] leading-relaxed text-ink-faint">
                Hubungi CS via WhatsApp jika nominal transfer berbeda atau butuh perubahan alamat setelah order dibuat.
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-[9px] font-semibold text-brand">
                <span className="rounded-full bg-brand-soft px-2 py-1">Senin–Sabtu · 09.00–21.00 WIB</span>
                <span className="rounded-full bg-brand-soft px-2 py-1">wa.me/628110001111</span>
              </div>
            </div>
          </aside>
        </form>

        <div className="mt-5 flex flex-col items-center justify-between gap-2 rounded-xl border border-line bg-card px-4 py-3 text-[9.5px] text-ink-faint sm:flex-row">
          <p className="inline-flex items-center gap-1.5">
            <Home className="h-3.5 w-3.5 text-brand" /> Pengiriman dari Sortir Hub Senopati Jakarta Selatan.
          </p>
          <p>Estimasi tiba mengikuti ETA trip · {groups.map((group) => formatDate(group.trip.etaMin)).join(" / ")}</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function CheckoutField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-[9px] font-semibold text-ink-faint">{label}</label>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none focus:border-brand"
      />
    </div>
  );
}
