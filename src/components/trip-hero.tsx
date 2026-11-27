"use client";

import { ArrowRight, CalendarDays, Landmark, MapPin, Plane, Sparkles, Timer } from "lucide-react";
import type { Trip } from "@/lib/types";
import { formatDate, formatDateRange } from "@/lib/format";
import { Countdown } from "./countdown";
import { cn } from "./ui";

export function TripHero({
  trip,
  trips,
  activeTripId,
  onSelectTrip,
  onExplore,
}: {
  trip: Trip;
  trips: Trip[];
  activeTripId: string | "all";
  onSelectTrip: (tripId: string) => void;
  onExplore: () => void;
}) {
  const activeTrips = trips.filter((entry) => entry.status === "open");
  const tripCount = trips.find((entry) => entry.status === "open") ? activeTrips.length : activeTrips.length;
  const remainingKg = Math.max(0, trip.capacityKg - trip.usedKg);
  const usedPct = Math.round((trip.usedKg / trip.capacityKg) * 100);
  const fxSymbol = trip.fxCurrency === "JPY" ? "¥" : trip.fxCurrency === "THB" ? "฿" : "₩";

  return (
    <section
      id="trip"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b5f59] via-[#0f766e] to-[#0b4f4a] text-white shadow-[0_18px_40px_-20px_rgba(15,118,110,0.6)] sm:rounded-3xl"
    >
      <div className="hero-grain pointer-events-none absolute inset-0 opacity-30" />
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-amber-300/20 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-7 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-9">
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-[9.5px] font-black uppercase tracking-[0.12em] text-white shadow-sm">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-card" />
              Open Pre-Order Batch
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9.5px] font-semibold tracking-wide text-teal-50 backdrop-blur">
              TRIP ID: #{trip.code} · {trip.batch}
            </span>
          </div>

          <h1 className="flex items-start gap-2.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[32px]">
            <span className="text-[30px] leading-none">{trip.flag}</span>
            {trip.title}
          </h1>
          <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-teal-50/80">{trip.heroCopy}</p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            <div className="rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <span className="flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-teal-100/80">
                <Timer className="h-3 w-3" /> Cutoff Order
              </span>
              <p className="mt-0.5 text-[13px] font-extrabold">{formatDate(trip.orderCutoffAt)}</p>
              <p className="text-[9.5px] text-teal-100/70">23:59 WIB</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <span className="flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-teal-100/80">
                <CalendarDays className="h-3 w-3" /> ETA Jakarta Hub
              </span>
              <p className="mt-0.5 text-[13px] font-extrabold">{formatDateRange(trip.etaMin, trip.etaMax)}</p>
              <p className="text-[9.5px] text-teal-100/70">Sortir &amp; dispatch</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <span className="flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-teal-100/80">
                <Landmark className="h-3 w-3" /> Kurs Flat Terkunci
              </span>
              <p className="tnum mt-0.5 text-[13px] font-extrabold">
                {fxSymbol}1 = Rp{trip.fxRate}
              </p>
              <p className="text-[9.5px] text-teal-100/70">Bebas fluktuasi valas</p>
            </div>
          </div>
        </div>

        <div className="w-full shrink-0 lg:w-[290px]">
          <Countdown target={trip.orderCutoffAt} variant="hero" className="w-full" />
          <div className="mt-2 rounded-2xl bg-card/95 p-3.5 text-ink shadow-lg ring-1 ring-slate-900/5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ink-faint">Kapasitas koper terisi</span>
              <span className="tnum font-bold text-ink">
                {trip.usedKg} / {trip.capacityKg} kg ({usedPct}%)
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-mid">
              <div
                className={cn("h-full rounded-full", usedPct > 85 ? "bg-amber-500" : "bg-brand")}
                style={{ width: `${usedPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[9px] text-ink-muted">
              Sisa <strong className="text-ink-soft">{remainingKg.toFixed(1)} kg</strong> untuk titipan baru.
            </p>
          </div>
          <button
            type="button"
            onClick={onExplore}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"
          >
            <Plane className="h-3.5 w-3.5" /> Jelajahi item trip ini <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="no-scrollbar relative z-10 flex items-center gap-2 overflow-x-auto border-t border-white/10 px-5 py-3 sm:px-8 lg:px-10">
        <span className="mr-1 flex shrink-0 items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-teal-100/80">
          <Sparkles className="h-3 w-3" /> Ganti trip:
        </span>
        {activeTrips.map((entry) => {
          const active = activeTripId === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectTrip(entry.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10.5px] font-semibold transition",
                active
                  ? "bg-card text-brand shadow-sm"
                  : "bg-white/10 text-teal-50 hover:bg-white/20",
              )}
            >
              <span>{entry.flag}</span>
              {entry.city}
              <span className={cn("hidden text-[9px] sm:inline", active ? "text-brand/60" : "text-teal-100/60")}>
                {entry.batch}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelectTrip("all")}
          className={cn(
            "shrink-0 rounded-lg px-3 py-1.5 text-[10.5px] font-semibold transition",
            activeTripId === "all" ? "bg-card text-brand shadow-sm" : "bg-white/10 text-teal-50 hover:bg-white/20",
          )}
        >
          Semua Trip Aktif ({tripCount})
        </button>
        <span className="ml-auto hidden shrink-0 items-center gap-1 text-[9.5px] text-teal-100/60 sm:flex">
          <MapPin className="h-3 w-3" /> {trip.city}, {trip.country}
        </span>
      </div>
    </section>
  );
}
