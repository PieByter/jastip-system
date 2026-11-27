"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Edit3,
  Plane,
  Plus,
  Star,
  Users,
  Weight,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateRange, formatForeign, formatIDR } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminButton, AdminField, AdminPageHeader, AdminStat, inputClass, selectClass } from "@/components/admin/admin-ui";
import { Modal, cn } from "@/components/ui";
import { TRIP_STATUS_LABEL } from "@/lib/status";
import type { Currency, Trip, TripDraft, TripStatus } from "@/lib/types";

const STATUS_OPTIONS: TripStatus[] = ["draft", "open", "closed", "purchasing", "in_transit", "arrived", "completed"];

const emptyTrip = (): TripDraft => ({
  title: "",
  code: "",
  batch: "Batch 01",
  country: "Jepang",
  countryCode: "JP",
  flag: "🇯🇵",
  city: "Tokyo",
  status: "draft",
  orderCutoffAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
  departAt: new Date(Date.now() + 20 * 86_400_000).toISOString(),
  etaMin: new Date(Date.now() + 24 * 86_400_000).toISOString(),
  etaMax: new Date(Date.now() + 28 * 86_400_000).toISOString(),
  fxRate: 108,
  fxCurrency: "JPY",
  capacityKg: 30,
  usedKg: 0,
  heroCopy: "",
  isFeatured: false,
});

const dateValue = (iso: string) => new Date(iso).toISOString().slice(0, 10);
const toIso = (value: string) => new Date(`${value}T00:00:00+07:00`).toISOString();

export default function AdminTripsPage() {
  const { state, createTrip, updateTrip } = useJastip();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);

  const openTrips = state.trips.filter((trip) => trip.status === "open").length;
  const openOrders = state.orders.filter((order) => !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status)).length;
  const totalCapacity = state.trips.reduce((sum, trip) => sum + trip.capacityKg, 0);
  const usedCapacity = state.trips.reduce((sum, trip) => sum + trip.usedKg, 0);
  const featured = state.trips.find((trip) => trip.isFeatured);

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Trip & Batch"
        title="Trip, Kurs, dan Kuota Koper"
        description="Kelola batch keberangkatan, cutoff order, ETA range, kurs terkunci, kapasitas bagasi, dan trip unggulan di etalase."
        actions={
          <AdminButton
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Buat Trip
          </AdminButton>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStat label="Total trip" value={String(state.trips.length)} note={`${openTrips} sedang open pre-order`} icon={Plane} />
        <AdminStat label="Order aktif" value={String(openOrders)} note="lintas semua trip" icon={Users} />
        <AdminStat label="Kapasitas koper" value={`${usedCapacity.toFixed(1)} / ${totalCapacity} kg`} note={`${Math.round((usedCapacity / Math.max(1, totalCapacity)) * 100)}% terisi`} icon={Weight} />
        <AdminStat label="Trip unggulan" value={featured?.city ?? "—"} note={featured ? `${featured.title} · ${featured.batch}` : "Belum ada trip unggulan"} icon={Star} />
      </div>

      <div className="mt-4 grid gap-3 xl:grid-cols-2">
        {state.trips.map((trip) => {
          const items = state.items.filter((item) => item.tripId === trip.id && !item.deletedAt);
          const orders = state.orders.filter((order) => order.tripId === trip.id);
          const activeOrders = orders.filter((order) => !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status));
          const revenue = orders
            .filter((order) => ["PAID", "PURCHASING", "IN_TRANSIT", "ARRIVED", "READY_TO_HANDOVER", "SHIPPED", "DELIVERED", "COMPLETED"].includes(order.status))
            .reduce((sum, order) => sum + order.total, 0);
          const usedPct = Math.round((trip.usedKg / Math.max(1, trip.capacityKg)) * 100);
          return (
            <section key={trip.id} className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-xl">{trip.flag}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-[13px] font-extrabold text-ink">{trip.title}</h2>
                      {trip.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider text-amber-700">
                          <Star className="h-2.5 w-2.5" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[8.5px] text-ink-faint">
                      #{trip.code} · {trip.batch} · {trip.city}, {trip.country}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-wider",
                      trip.status === "open"
                        ? "bg-brand text-white"
                        : trip.status === "draft"
                          ? "bg-surface-mid text-ink-muted"
                          : "bg-sky-50 text-sky-700",
                    )}
                  >
                    {TRIP_STATUS_LABEL[trip.status]}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(trip);
                      setFormOpen(true);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-brand/40 hover:text-brand"
                    aria-label="Edit trip"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 px-4 py-3 text-[9px] sm:grid-cols-4">
                <div>
                  <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Cutoff</p>
                  <p className="mt-0.5 font-semibold text-ink">{formatDate(trip.orderCutoffAt)}</p>
                </div>
                <div>
                  <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Keberangkatan</p>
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
                  <span className="text-ink-faint">Kapasitas koper · {items.length} item · {activeOrders.length} order aktif</span>
                  <span className="tnum font-bold text-ink">{trip.usedKg} / {trip.capacityKg} kg ({usedPct}%)</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-mid">
                  <div className={cn("h-full rounded-full", usedPct >= 85 ? "bg-amber-500" : "bg-brand")} style={{ width: `${Math.min(100, usedPct)}%` }} />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5 text-[8px] text-ink-faint">
                    <span className="rounded bg-surface-low px-1.5 py-0.5">{formatForeign(orders.reduce((sum, order) => sum + order.items.reduce((total, item) => total + item.priceForeign * item.qty, 0), 0), trip.fxCurrency)} nilai belanja</span>
                    <span className="rounded bg-surface-low px-1.5 py-0.5">{formatIDR(revenue)} terbayar</span>
                  </div>
                  <Link href={`/?trip=${trip.id}`} className="inline-flex items-center gap-1 text-[8.5px] font-bold text-brand">
                    Lihat etalase <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <TripFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        trip={editing}
        onSave={(draft) => {
          if (editing) updateTrip(editing.id, draft);
          else createTrip(draft);
          setFormOpen(false);
        }}
      />
    </AdminShell>
  );
}

function TripFormModal({
  open,
  onClose,
  trip,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  trip: Trip | null;
  onSave: (draft: TripDraft) => void;
}) {
  const [draft, setDraft] = useState<TripDraft>(emptyTrip);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDraft(
      trip
        ? {
            title: trip.title,
            code: trip.code,
            batch: trip.batch,
            country: trip.country,
            countryCode: trip.countryCode,
            flag: trip.flag,
            city: trip.city,
            status: trip.status,
            orderCutoffAt: trip.orderCutoffAt,
            departAt: trip.departAt,
            etaMin: trip.etaMin,
            etaMax: trip.etaMax,
            fxRate: trip.fxRate,
            fxCurrency: trip.fxCurrency,
            capacityKg: trip.capacityKg,
            usedKg: trip.usedKg,
            heroCopy: trip.heroCopy,
            isFeatured: trip.isFeatured,
          }
        : emptyTrip(),
    );
    setError("");
  }, [open, trip]);

  return (
    <Modal open={open} onClose={onClose} className="sm:max-w-2xl" labelledBy="trip-form-title">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.title.trim() || !draft.code.trim() || !draft.city.trim()) {
            setError("Judul, kode trip, dan kota wajib diisi.");
            return;
          }
          setError("");
          onSave(draft);
        }}
        className="p-6 pt-10 sm:p-7 sm:pt-8"
      >
        <h2 id="trip-form-title" className="text-base font-extrabold text-ink">
          {trip ? "Edit Trip" : "Buat Trip Baru"}
        </h2>
        <p className="mt-1 text-[10px] text-ink-faint">
          Tanggal cutoff & ETA dipakai sebagai acuan etalase dan timeline order. Kurs dikunci per trip.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <AdminField label="Judul trip" className="sm:col-span-2">
            <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={inputClass} placeholder="Tokyo Winter Spree 2027" />
          </AdminField>
          <AdminField label="Kode trip">
            <input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value.toUpperCase() })} className={inputClass} placeholder="TYO-W27" />
          </AdminField>
          <AdminField label="Batch">
            <input value={draft.batch} onChange={(event) => setDraft({ ...draft, batch: event.target.value })} className={inputClass} placeholder="Batch 01" />
          </AdminField>
          <AdminField label="Negara">
            <input value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value })} className={inputClass} />
          </AdminField>
          <AdminField label="Kode negara (ISO-2)">
            <input value={draft.countryCode} onChange={(event) => setDraft({ ...draft, countryCode: event.target.value.toUpperCase() })} className={inputClass} placeholder="JP" />
          </AdminField>
          <AdminField label="Kota">
            <input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} className={inputClass} placeholder="Tokyo" />
          </AdminField>
          <AdminField label="Flag emoji">
            <input value={draft.flag} onChange={(event) => setDraft({ ...draft, flag: event.target.value })} className={inputClass} placeholder="🇯🇵" />
          </AdminField>
          <AdminField label="Status trip">
            <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as TripStatus })} className={selectClass}>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{TRIP_STATUS_LABEL[status]}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Mata uang">
            <select value={draft.fxCurrency} onChange={(event) => setDraft({ ...draft, fxCurrency: event.target.value as Currency })} className={selectClass}>
              {(["JPY", "THB", "KRW"] as Currency[]).map((currency) => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Cutoff order">
            <input type="date" value={dateValue(draft.orderCutoffAt)} onChange={(event) => setDraft({ ...draft, orderCutoffAt: toIso(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Tanggal berangkat">
            <input type="date" value={dateValue(draft.departAt)} onChange={(event) => setDraft({ ...draft, departAt: toIso(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="ETA minimum">
            <input type="date" value={dateValue(draft.etaMin)} onChange={(event) => setDraft({ ...draft, etaMin: toIso(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="ETA maksimum">
            <input type="date" value={dateValue(draft.etaMax)} onChange={(event) => setDraft({ ...draft, etaMax: toIso(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label={`Kurs (IDR per ${draft.fxCurrency})`}>
            <input type="number" step="0.01" value={draft.fxRate} onChange={(event) => setDraft({ ...draft, fxRate: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Kapasitas koper (kg)">
            <input type="number" step="0.1" value={draft.capacityKg} onChange={(event) => setDraft({ ...draft, capacityKg: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Terpakai (kg)">
            <input type="number" step="0.1" value={draft.usedKg} onChange={(event) => setDraft({ ...draft, usedKg: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Deskripsi hero" className="sm:col-span-2">
            <textarea value={draft.heroCopy} onChange={(event) => setDraft({ ...draft, heroCopy: event.target.value })} rows={3} className="w-full rounded-lg border border-line px-2.5 py-2 text-[10px] outline-none focus:border-brand" placeholder="Cerita singkat trip, toko yang dikunjungi, dan jaminan keaslian." />
          </AdminField>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[9.5px] font-semibold text-ink-soft">
          <input type="checkbox" checked={draft.isFeatured} onChange={(event) => setDraft({ ...draft, isFeatured: event.target.checked })} className="h-3.5 w-3.5 accent-teal-700" />
          Jadikan trip unggulan di hero etalase
        </label>

        {error && <p className="mt-2 text-[10px] font-medium text-rose-600">{error}</p>}

        <div className="mt-4 flex gap-2">
          <AdminButton variant="secondary" className="flex-1" onClick={onClose}>Batal</AdminButton>
          <AdminButton type="submit" className="flex-1">{trip ? "Simpan Perubahan" : "Buat Trip"}</AdminButton>
        </div>
      </form>
    </Modal>
  );
}
