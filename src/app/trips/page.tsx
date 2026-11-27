"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  PackageSearch,
  Plane,
  Sparkles,
  Timer,
  Weight,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateRange, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/components/ui";
import { TRIP_STATUS_LABEL } from "@/lib/status";
import type { TripStatus } from "@/lib/types";

const TRIP_TONE: Record<TripStatus, string> = {
  draft: "bg-surface-mid text-ink-muted border-line",
  open: "bg-teal-50 text-teal-700 border-teal-200",
  closed: "bg-surface-mid text-ink-faint border-line",
  purchasing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  in_transit: "bg-sky-50 text-sky-700 border-sky-200",
  arrived: "bg-violet-50 text-violet-700 border-violet-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function TripsPage() {
  const { state } = useJastip();
  const bookableTrips = state.trips.filter((trip) => trip.status === "open");
  const journeyTrips = state.trips.filter((trip) => ["purchasing", "in_transit", "arrived"].includes(trip.status));
  const historicalTrips = state.trips.filter((trip) => trip.status === "completed");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b5f59] via-brand to-[#0b4f4a] px-6 py-7 text-white sm:rounded-3xl sm:px-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-teal-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white">
                <Sparkles className="h-3 w-3" /> {bookableTrips.length} trip buka
              </span>
              <h1 className="mt-2.5 text-[26px] font-extrabold tracking-tight sm:text-[32px]">Trip Aktif TitipGo</h1>
              <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-teal-50/80">
                Pilih batch keberangkatan, cek cutoff dan estimasi tiba, lalu titip barang dari official store di kota
                tujuan. Setiap trip punya kurs dan kuota koper sendiri.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-[10.5px] font-bold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"
            >
              Lihat semua barang <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight text-ink">Batch yang bisa dititipi</h2>
            <p className="mt-0.5 text-[10px] text-ink-faint">Status kuota diperbarui dari admin Ops Console.</p>
          </div>
          <span className="hidden items-center gap-1 rounded-full border border-line bg-card px-2.5 py-1 text-[8.5px] font-semibold text-ink-muted sm:inline-flex">
            <Timer className="h-3 w-3 text-brand" /> Cutoff mengikuti WIB
          </span>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {bookableTrips.map((trip) => {
            const items = state.items.filter((item) => item.tripId === trip.id && item.isActive && !item.deletedAt);
            const minPrice = items.length ? Math.min(...items.map((item) => item.priceIdr)) : 0;
            const remainingKg = Math.max(0, trip.capacityKg - trip.usedKg);
            const usedPct = Math.round((trip.usedKg / Math.max(1, trip.capacityKg)) * 100);
            return (
              <article key={trip.id} className="overflow-hidden rounded-2xl border border-line bg-card shadow-card transition hover:border-line-strong hover:shadow-float">
                <div className="border-b border-line px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-low text-2xl">{trip.flag}</span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[14px] font-extrabold text-ink">{trip.title}</h3>
                          <span className="rounded-full bg-surface-mid px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-ink-soft">
                            {trip.batch}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink-faint">
                          <MapPin className="h-3 w-3" /> {trip.city}, {trip.country} · #{trip.code}
                        </p>
                      </div>
                    </div>
                    <span className={cn("shrink-0 rounded-full border px-2 py-1 text-[8px] font-bold uppercase tracking-wider", TRIP_TONE[trip.status])}>
                      {TRIP_STATUS_LABEL[trip.status]}
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-[10.5px] leading-relaxed text-ink-faint">{trip.heroCopy}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 px-4 py-3 text-[9px] sm:grid-cols-4">
                  <div>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Cutoff</p>
                    <p className="mt-0.5 font-semibold text-ink">{formatDate(trip.orderCutoffAt)}</p>
                  </div>
                  <div>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Berangkat</p>
                    <p className="mt-0.5 font-semibold text-ink">{formatDate(trip.departAt)}</p>
                  </div>
                  <div>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">ETA Jakarta</p>
                    <p className="mt-0.5 font-semibold text-ink">{formatDateRange(trip.etaMin, trip.etaMax)}</p>
                  </div>
                  <div>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Kurs</p>
                    <p className="tnum mt-0.5 font-semibold text-ink">1 {trip.fxCurrency} = {formatIDR(trip.fxRate)}</p>
                  </div>
                </div>

                <div className="border-t border-line px-4 py-3">
                  <div className="flex items-center justify-between text-[8.5px]">
                    <span className="inline-flex items-center gap-1 text-ink-faint">
                      <Weight className="h-3 w-3 text-brand" /> Sisa {remainingKg.toFixed(1)} kg · {items.length} item
                    </span>
                    <span className="tnum font-bold text-ink">{trip.usedKg}/{trip.capacityKg} kg ({usedPct}%)</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-mid">
                    <div className={cn("h-full rounded-full", usedPct >= 85 ? "bg-amber-500" : "bg-brand")} style={{ width: `${Math.min(100, usedPct)}%` }} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[7.5px] text-ink-muted">Mulai dari</p>
                      <p className="tnum text-[13px] font-extrabold text-ink">{minPrice ? formatIDR(minPrice) : "Belum ada item"}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link href={`/?trip=${trip.id}`} className="rounded-lg border border-line px-2.5 py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                        Belanja
                      </Link>
                      <Link href={`/trips/${trip.id}`} className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-[8.5px] font-bold text-white hover:bg-brand-deep">
                        Lihat trip <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {bookableTrips.length === 0 && (
          <div className="mt-4 flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card px-6 text-center">
            <Plane className="h-8 w-8 text-ink-muted" />
            <p className="mt-2 text-sm font-bold text-ink">Belum ada trip aktif</p>
            <p className="mt-1 text-xs text-ink-faint">Ikuti WhatsApp atau cek kembali beberapa hari lagi.</p>
          </div>
        )}

        {journeyTrips.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[14px] font-extrabold text-ink">Perjalanan berlangsung</h2>
            <p className="mt-0.5 text-[9.5px] text-ink-faint">Order baru ditutup, tetapi tracking dan pengiriman batch ini tetap berjalan.</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {journeyTrips.map((trip) => (
                <Link key={trip.id} href={`/trips/${trip.id}`} className="flex items-center gap-2.5 rounded-xl border border-line bg-card p-3 hover:border-brand/30">
                  <span className="text-xl">{trip.flag}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-bold text-ink">{trip.title}</p>
                    <p className="text-[8px] text-ink-faint">{trip.batch} · {TRIP_STATUS_LABEL[trip.status]} · ETA {formatDateRange(trip.etaMin, trip.etaMax)}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {historicalTrips.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[14px] font-extrabold text-ink">Riwayat Trip</h2>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {historicalTrips.map((trip) => (
                <Link key={trip.id} href={`/trips/${trip.id}`} className="flex items-center gap-2.5 rounded-xl border border-line bg-card p-3 hover:border-brand/30">
                  <span className="text-xl">{trip.flag}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-bold text-ink">{trip.title}</p>
                    <p className="text-[8px] text-ink-faint">{formatDateRange(trip.etaMin, trip.etaMax)} · {TRIP_STATUS_LABEL[trip.status]}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: CalendarDays, title: "Cutoff transparan", text: "Tanggal terakhir order terlihat sebelum checkout." },
            { icon: PackageSearch, title: "Kuota koper", text: "Sisa slot bagasi dihitung dari item yang sudah dibayar." },
            { icon: Plane, title: "ETA terverifikasi", text: "Perubahan jadwal masuk ke timeline order buyer." },
          ].map((entry) => (
            <div key={entry.title} className="flex items-start gap-2 rounded-xl border border-line bg-card p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <entry.icon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[10px] font-bold text-ink">{entry.title}</p>
                <p className="mt-0.5 text-[8.5px] leading-relaxed text-ink-faint">{entry.text}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
