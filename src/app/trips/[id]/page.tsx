"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  Landmark,
  MapPin,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateRange, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ItemCard } from "@/components/item-card";
import { Countdown } from "@/components/countdown";
import { cn } from "@/components/ui";
import { TRIP_STATUS_LABEL } from "@/lib/status";

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const { state } = useJastip();
  const trip = state.trips.find((entry) => entry.id === params.id);
  const items = trip
    ? state.items.filter((item) => item.tripId === trip.id && item.isActive && !item.deletedAt)
    : [];
  const isOpen = trip?.status === "open";

  if (!trip) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <Plane className="h-9 w-9 text-ink-muted" />
          <h1 className="mt-3 text-xl font-extrabold text-ink">Trip tidak ditemukan</h1>
          <p className="mt-1 text-sm text-ink-faint">Link mungkin sudah berubah. Lihat daftar trip yang sedang aktif.</p>
          <Link href="/trips" className="mt-4 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">Lihat Trip Aktif</Link>
        </main>
        <SiteFooter />
      </>
    );
  }

  const usedPct = Math.round((trip.usedKg / Math.max(1, trip.capacityKg)) * 100);
  const remainingKg = Math.max(0, trip.capacityKg - trip.usedKg);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-1.5 text-[10px] text-ink-muted">
          <Link href="/trips" className="hover:text-brand">Trip Aktif</Link>
          <ArrowRight className="h-3 w-3" />
          <span className="text-ink-soft">{trip.title}</span>
        </nav>

        <section className="relative mt-3 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b5f59] via-brand to-[#0b4f4a] px-5 py-6 text-white sm:rounded-3xl sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[8.5px] font-black uppercase tracking-wider text-white">
                  {trip.flag} {TRIP_STATUS_LABEL[trip.status]}
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[8.5px] font-semibold text-teal-50">
                  #{trip.code} · {trip.batch}
                </span>
              </div>
              <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight">{trip.title}</h1>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-teal-50/75">
                <MapPin className="h-3 w-3" /> {trip.city}, {trip.country}
              </p>
              <p className="mt-2 max-w-xl text-[11.5px] leading-relaxed text-teal-50/85">{trip.heroCopy}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Cutoff", value: formatDate(trip.orderCutoffAt) },
                  { label: "Berangkat", value: formatDate(trip.departAt) },
                  { label: "ETA Jakarta", value: formatDateRange(trip.etaMin, trip.etaMax) },
                  { label: "Kurs", value: `1 ${trip.fxCurrency} = ${formatIDR(trip.fxRate)}` },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-2 backdrop-blur-sm">
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-teal-100/70">{metric.label}</p>
                    <p className="tnum mt-0.5 text-[10.5px] font-bold">{metric.value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[290px]">
              {isOpen ? (
                <Countdown target={trip.orderCutoffAt} variant="hero" className="w-full" />
              ) : (
                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                  <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                    <Info className="h-3.5 w-3.5" /> Order ditutup
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-teal-50/80">
                    Trip ini sudah melewati fase pre-order. Kamu masih bisa melihat barang dan timeline pengiriman.
                  </p>
                </div>
              )}
              <div className="rounded-2xl bg-card/95 p-3.5 text-ink shadow-lg">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-ink-faint">Kapasitas koper</span>
                  <span className="tnum font-bold text-ink">{trip.usedKg} / {trip.capacityKg} kg</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-mid">
                  <div className={cn("h-full rounded-full", usedPct >= 85 ? "bg-amber-500" : "bg-brand")} style={{ width: `${Math.min(100, usedPct)}%` }} />
                </div>
                <p className="mt-1.5 text-[8px] text-ink-muted">Sisa {remainingKg.toFixed(1)} kg untuk titipan baru.</p>
              </div>
              {isOpen && (
                <Link href={`/?trip=${trip.id}`} className="flex items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2 text-[10px] font-bold ring-1 ring-white/20 backdrop-blur hover:bg-white/25">
                  <ShoppingBag className="h-3.5 w-3.5" /> Lihat semua barang trip
                </Link>
              )}
            </div>
          </div>
        </section>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-[16px] font-extrabold text-ink">Barang dari trip ini</h2>
                <p className="mt-0.5 text-[9.5px] text-ink-faint">{items.length} item pre-order · kuota terbatas</p>
              </div>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-1 text-[8px] font-bold text-teal-700">
                {trip.flag} {trip.city}
              </span>
            </div>
            {items.length > 0 ? (
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} trip={trip} />
                ))}
              </div>
            ) : (
              <div className="mt-3 flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card px-6 text-center">
                <ShoppingBag className="h-7 w-7 text-ink-muted" />
                <p className="mt-2 text-xs font-bold text-ink">Belum ada item di trip ini</p>
                <p className="mt-1 text-[10px] text-ink-faint">Admin belum mempublikasikan barang untuk batch ini.</p>
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold text-ink">
                <CalendarDays className="h-3.5 w-3.5 text-brand" /> Rute &amp; jadwal
              </h2>
              <div className="mt-3 space-y-0">
                {[
                  { icon: Clock3, title: "Cutoff order", desc: formatDate(trip.orderCutoffAt), active: true },
                  { icon: Plane, title: "Keberangkatan", desc: formatDate(trip.departAt), active: true },
                  { icon: Truck, title: "In transit", desc: "Penerbangan & customs", active: true },
                  { icon: CheckCircle2, title: "Tiba di Jakarta", desc: formatDateRange(trip.etaMin, trip.etaMax), active: false },
                ].map((step, index) => (
                  <div key={step.title} className="relative flex gap-2.5 pb-3 last:pb-0">
                    {index < 3 && <span className="absolute left-[11px] top-6 h-[calc(100%-0.75rem)] w-px bg-line" />}
                    <span className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", step.active ? "bg-brand-soft text-brand" : "bg-surface-mid text-ink-muted")}>
                      <step.icon className="h-3 w-3" />
                    </span>
                    <div>
                      <p className="text-[9.5px] font-bold text-ink">{step.title}</p>
                      <p className="text-[8.5px] text-ink-faint">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold text-ink">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Kebijakan trip
              </h2>
              <ul className="mt-2 space-y-1.5 text-[8.5px] leading-relaxed text-ink-faint">
                <li className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Barang dibeli langsung oleh shopper di official store.</li>
                <li className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Kurs dikunci saat checkout, tidak berubah setelah order.</li>
                <li className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Ongkir domestik dibayar terpisah setelah barang tiba.</li>
                <li className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Klaim 2x24 jam setelah DELIVERED dengan bukti video unboxing.</li>
              </ul>
            </section>

            <section className="rounded-2xl border border-line bg-gradient-to-br from-brand to-brand-deep p-4 text-white shadow-card">
              <p className="flex items-center gap-1.5 text-[10px] font-bold"><Landmark className="h-3.5 w-3.5" /> Escrow TitipGo</p>
              <p className="mt-1 text-[8.5px] leading-relaxed text-teal-50/80">
                Dana pembayaran ditahan hingga barang lolos sortir Jakarta. Refund dan kuitansi ditangani admin.
              </p>
            </section>
          </aside>
        </div>

        <div className="mt-5">
          <Link href="/trips" className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke daftar trip
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
