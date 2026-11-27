"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Info,
  Landmark,
  LockKeyhole,
  Minus,
  Plane,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateRange, formatForeign, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ItemCard } from "@/components/item-card";
import { QuotaBar, cn } from "@/components/ui";

export default function ItemDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { state, addToCart, notify } = useJastip();
  const item = state.items.find((entry) => entry.slug === params.slug);
  const [variantId, setVariantId] = useState(item?.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const [imageView, setImageView] = useState(0);

  const trip = item ? state.trips.find((entry) => entry.id === item.tripId) : undefined;
  const variant = item?.variants.find((entry) => entry.id === variantId) ?? item?.variants[0];
  const remaining = item ? Math.max(0, item.quota - item.sold) : 0;
  const soldOut = remaining === 0;
  const unitPrice = variant?.priceIdrOverride ?? item?.priceIdr ?? 0;
  const fee = Math.round((unitPrice * (item?.feePct ?? 10)) / 100);

  const related = useMemo(() => {
    if (!item) return [];
    return state.items
      .filter(
        (entry) =>
          entry.id !== item.id &&
          entry.isActive &&
          state.trips.some((current) => current.id === entry.tripId && current.status === "open"),
      )
      .sort((a, b) => {
        const aScore = (a.category === item.category ? 2 : 0) + (a.country === item.country ? 1 : 0);
        const bScore = (b.category === item.category ? 2 : 0) + (b.country === item.country ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 3);
  }, [item, state.items, state.trips]);

  if (!item) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-mid text-ink-faint">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Barang tidak ditemukan</h1>
          <p className="mt-2 text-sm text-ink-faint">
            Link mungkin sudah kedaluwarsa atau barang telah dihapus. Etalase tetap bisa dijelajahi.
          </p>
          <Link href="/" className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
            Kembali ke Etalase
          </Link>
        </main>
        <SiteFooter />
      </>
    );
  }

  const available = item.isActive && !item.deletedAt && trip?.status === "open" && !soldOut;
  const fxSymbol = item.currency === "JPY" ? "¥" : item.currency === "THB" ? "฿" : "₩";

  const handleAdd = () => {
    if (!available) {
      notify("Barang belum tersedia untuk trip ini.", "Buka halaman tracking atau hubungi CS untuk waiting list.");
      return;
    }
    addToCart(item.id, variant?.id, qty);
  };

  const handleBuyNow = () => {
    if (!available) return;
    const result = addToCart(item.id, variant?.id, qty);
    if (result.ok) setTimeout(() => router.push("/checkout"), 120);
  };

  const gallery = item.images?.filter(Boolean).length ? item.images.filter(Boolean) : [item.image];
  const views = gallery.map((src, index) => ({
    src,
    label: index === 0 ? "Tampak depan" : `Foto ${index + 1}`,
    position: "object-center",
  }));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <Link href="/" className="hover:text-brand">Etalase</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/?country=${encodeURIComponent(item.country)}`} className="hover:text-brand">{item.country}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="truncate text-ink-soft">{item.name}</span>
        </nav>

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <div className="overflow-hidden rounded-2xl border border-line bg-card p-2 shadow-card">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-low">
                <Image
                  src={views[imageView]?.src ?? item.image}
                  alt={item.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 620px, 100vw"
                  className={cn("object-cover", views[imageView]?.position)}
                />
                <span className="absolute left-3 top-3 rounded-full bg-card/95 px-2.5 py-1 text-[9.5px] font-bold text-ink shadow-sm backdrop-blur">
                  {item.flag} {item.city} · {item.category}
                </span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                  <BadgeCheck className="h-3 w-3" /> Official Store
                </span>
                {soldOut && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/25 backdrop-blur-[2px]">
                    <span className="rounded-full bg-card px-5 py-2.5 text-xs font-black uppercase tracking-wider text-rose-600 shadow-lg">
                      Kuota Penuh
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {views.map((view, index) => (
                  <button
                    key={`${view.src}-${index}`}
                    type="button"
                    onClick={() => setImageView(index)}
                    className={cn(
                      "relative aspect-[4/3] overflow-hidden rounded-lg border-2 bg-surface-low transition",
                      imageView === index ? "border-brand" : "border-transparent hover:border-line-strong",
                    )}
                  >
                    <Image src={view.src} alt={`${item.name} - ${view.label}`} fill sizes="180px" className={cn("object-cover", view.position)} />
                    <span className="absolute inset-x-0 bottom-0 bg-slate-900/50 px-1.5 py-0.5 text-left text-[8px] font-semibold text-white">
                      {view.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-card p-5 shadow-card">
              <h2 className="text-sm font-extrabold text-ink">Deskripsi Produk</h2>
              <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">{item.description}</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-dashed border-line pt-4 text-[11px]">
                {[
                  ["Brand", item.brand],
                  ["Kategori", item.category],
                  ["Official store", item.store],
                  ["Berat / pcs", `${item.weightKg} kg`],
                  ["SKU", item.id.replace("itm-", "TGO-").toUpperCase()],
                  ["Tipe", "Pre-order per trip"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[9.5px] uppercase tracking-wider text-ink-muted">{label}</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                  <Plane className="h-4 w-4 text-brand" /> Jadwal Trip
                </h3>
                <div className="mt-3 space-y-2.5 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Cutoff order</span>
                    <span className="text-right font-semibold text-ink">{formatDate(trip!.orderCutoffAt)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Keberangkatan</span>
                    <span className="text-right font-semibold text-ink">{formatDate(trip!.departAt)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">ETA Jakarta</span>
                    <span className="text-right font-semibold text-ink">{formatDateRange(trip!.etaMin, trip!.etaMax)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Kurs terkunci</span>
                    <span className="text-right font-semibold text-ink">{fxSymbol}1 = Rp{trip!.fxRate}</span>
                  </div>
                </div>
                <Link href={`/?trip=${trip!.id}`} className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-brand">
                  Lihat semua item trip <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                  <ReceiptText className="h-4 w-4 text-brand" /> Transparansi Biaya
                </h3>
                <div className="mt-3 space-y-2.5 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Harga retail</span>
                    <span className="tnum font-semibold text-ink">{formatForeign(item.priceForeign, item.currency)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Kurs trip</span>
                    <span className="tnum font-semibold text-ink">Rp{trip!.fxRate}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Handling fee ({item.feePct}%)</span>
                    <span className="tnum font-semibold text-ink">{formatIDR(fee)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Ongkir domestik</span>
                    <span className="text-right font-semibold text-ink">Ditagih setelah tiba</span>
                  </div>
                </div>
                <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[9px] leading-relaxed text-amber-900/80">
                  <Info className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" /> Fee &amp; kurs dikunci saat checkout,
                  perubahan kurs setelahnya tidak memengaruhi order.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-[92px] lg:self-start">
            <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-line bg-surface-low px-2.5 py-1 text-[9px] font-bold text-ink-soft">
                  {item.flag} {item.city} · {item.country}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[9px] font-bold text-brand">
                  <BadgeCheck className="h-3 w-3" /> Verified Outlet
                </span>
                {remaining <= 3 && remaining > 0 && (
                  <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-wide text-white">
                    Sisa {remaining} slot
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-ink">{item.name}</h1>
              <p className="mt-1 text-[11px] text-ink-faint">
                {item.brand} · dijual oleh shopper TitipGo di {item.store}
              </p>

              <div className="mt-4">
                <QuotaBar sold={item.sold} quota={item.quota} />
              </div>

              <div className="mt-4 flex items-end justify-between rounded-xl bg-surface-low px-4 py-3">
                <div>
                  <p className="tnum text-[26px] font-extrabold leading-none tracking-tight text-ink">{formatIDR(unitPrice)}</p>
                  <p className="tnum mt-1 text-[10px] text-ink-faint">
                    ≈ {formatForeign(item.priceForeign, item.currency)} · belum termasuk fee jastip {item.feePct}%
                  </p>
                </div>
                <div className="text-right text-[9.5px] text-ink-faint">
                  <p>Estimasi fee</p>
                  <p className="tnum text-[11px] font-bold text-ink">{formatIDR(fee)}</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-faint">Pilih varian</p>
                <div className="flex flex-wrap gap-2">
                  {item.variants.map((entry) => {
                    const active = (variantId ?? item.variants[0]?.id) === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setVariantId(entry.id)}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-[10.5px] transition",
                          active
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-line bg-card text-ink-soft hover:border-line-strong",
                        )}
                      >
                        <span className="flex items-center gap-1 font-bold">
                          {active && <Check className="h-3 w-3" />} {entry.label}
                        </span>
                        <span className="mt-0.5 block text-[9px] text-ink-faint">
                          {entry.priceIdrOverride ? formatIDR(entry.priceIdrOverride) : formatIDR(item.priceIdr)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center rounded-xl border border-line">
                  <button
                    type="button"
                    onClick={() => setQty((current) => Math.max(1, current - 1))}
                    className="flex h-10 w-9 items-center justify-center text-ink-faint hover:text-ink"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tnum w-8 text-center text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((current) => Math.min(Math.max(1, remaining), current + 1))}
                    className="flex h-10 w-9 items-center justify-center text-ink-faint hover:text-ink"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="text-right">
                  <p className="text-[9.5px] text-ink-faint">Subtotal {qty} pcs</p>
                  <p className="tnum text-base font-extrabold text-ink">{formatIDR(unitPrice * qty)}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-2">
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={!available}
                  className={cn(
                    "flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[12.5px] font-bold transition active:scale-[0.99]",
                    available
                      ? "bg-brand text-white shadow-sm hover:bg-brand-deep"
                      : "cursor-not-allowed bg-surface-mid text-ink-muted",
                  )}
                >
                  <ShoppingBag className="h-4 w-4" /> {available ? "Tambah ke Keranjang" : "Kuota Tidak Tersedia"}
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!available}
                  className={cn(
                    "flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-[11.5px] font-bold transition",
                    available
                      ? "border-brand/30 bg-brand-soft text-brand hover:bg-teal-100"
                      : "cursor-not-allowed border-line bg-surface-low text-ink-muted",
                  )}
                >
                  Titip Sekarang <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 space-y-2 border-t border-dashed border-line pt-3 text-[10px] text-ink-soft">
                <p className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" /> Dana ditahan di escrow hingga
                  barang lolos sortir Jakarta.
                </p>
                <p className="flex items-start gap-2">
                  <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" /> Bukti pembayaran disimpan private,
                  akses lewat signed URL.
                </p>
                <p className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" /> Ongkir domestik dibayar terpisah setelah
                  barang tiba.
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-card p-3">
                <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                  <CalendarDays className="h-3 w-3 text-brand" /> Cutoff
                </p>
                <p className="mt-1 text-[11px] font-bold text-ink">{formatDate(trip!.orderCutoffAt)}</p>
              </div>
              <div className="rounded-xl border border-line bg-card p-3">
                <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                  <Clock3 className="h-3 w-3 text-brand" /> ETA Jakarta
                </p>
                <p className="mt-1 text-[11px] font-bold text-ink">{formatDateRange(trip!.etaMin, trip!.etaMax)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-line bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-ink">Cara Kerja Titipan</h2>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-faint">
              <Store className="h-3.5 w-3.5 text-brand" /> Belanja langsung oleh shopper, bukan dropship
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: ShoppingBag, title: "Pesan & reservasi kuota", text: "Kuota koper dikunci saat order dibuat agar tidak oversell." },
              { icon: Landmark, title: "Bayar via transfer", text: "Transfer sesuai nominal + kode unik, unggah bukti di halaman order." },
              { icon: Plane, title: "Shopper belanja", text: "Checklist belanja per toko, qty aktual, dan struk asli diunggah." },
              { icon: Truck, title: "Lacak & terima", text: "Ongkir domestik dibayar setelah tiba, lalu lacak resi sampai diterima." },
            ].map((step, index) => (
              <div key={step.title} className="rounded-xl bg-surface-low/70 p-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-card text-brand ring-1 ring-line">
                    <step.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-wider text-ink-muted">0{index + 1}</span>
                </div>
                <p className="mt-2 text-[11px] font-bold text-ink">{step.title}</p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-ink-faint">{step.text}</p>
              </div>
            ))}
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-ink">Titipan lain yang mungkin kamu suka</h2>
              <Link href="/" className="inline-flex items-center gap-1 text-[10px] font-bold text-brand">
                Lihat semua <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((entry) => (
                <ItemCard key={entry.id} item={entry} trip={state.trips.find((current) => current.id === entry.tripId)} />
              ))}
            </div>
          </div>
        )}

        <div className="mt-6">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke etalase
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
