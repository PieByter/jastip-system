"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LockKeyhole,
  PackageCheck,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { useJastip, ordersForUser } from "@/lib/store";
import { formatDate, formatDateRange, formatIDR } from "@/lib/format";
import { StatusBadge, cn } from "@/components/ui";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import type { Order, OrderStatus } from "@/lib/types";

const TABS = [
  { id: "all", label: "Semua" },
  { id: "action", label: "Perlu Tindakan" },
  { id: "process", label: "Diproses" },
  { id: "shipped", label: "Dikirim" },
  { id: "done", label: "Selesai" },
  { id: "cancelled", label: "Dibatalkan" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function tabFor(order: Order): TabId {
  if (["PENDING_PAYMENT", "PAYMENT_SUBMITTED", "AWAITING_SHIPPING_PAYMENT", "ARRIVED"].includes(order.status)) return "action";
  if (["PAID", "PURCHASING", "IN_TRANSIT", "READY_TO_HANDOVER"].includes(order.status)) return "process";
  if (order.status === "SHIPPED") return "shipped";
  if (["DELIVERED", "COMPLETED"].includes(order.status)) return "done";
  return "cancelled";
}

const CTA: Partial<Record<OrderStatus, string>> = {
  PENDING_PAYMENT: "Bayar Sekarang",
  PAYMENT_SUBMITTED: "Cek Verifikasi",
  PAID: "Lacak Pesanan",
  PURCHASING: "Lacak Pesanan",
  IN_TRANSIT: "Lacak Pesanan",
  ARRIVED: "Bayar Ongkir",
  AWAITING_SHIPPING_PAYMENT: "Cek Ongkir",
  READY_TO_HANDOVER: "Lacak Pesanan",
  SHIPPED: "Lacak Paket",
  DELIVERED: "Lihat Order",
  COMPLETED: "Lihat Kuitansi",
  CANCELLED: "Lihat Order",
};

export function OrdersList() {
  const { state, user, hydrated, openAuth } = useJastip();
  const searchParams = useSearchParams();
  const createdCodes = (searchParams.get("created") ?? "").split(",").filter(Boolean);
  const [tab, setTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");

  const orders = useMemo(() => ordersForUser(state, state.currentUserId), [state]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "all" && tabFor(order) !== tab) return false;
      if (!q) return true;
      const trip = state.trips.find((entry) => entry.id === order.tripId);
      return [order.code, order.buyerName, trip?.title, ...order.items.map((item) => item.nameSnapshot)]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(q));
    });
  }, [orders, tab, query, state.trips]);

  const needAction = orders.filter((order) => tabFor(order) === "action").length;
  const active = orders.filter((order) => !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status)).length;
  const escrow = orders
    .filter((order) => order.status !== "CANCELLED")
    .reduce((sum, order) => sum + order.payments.filter((payment) => payment.status === "confirmed").reduce((total, payment) => total + payment.amount, 0), 0);

  if (!hydrated) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1100px] px-4 py-6">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-high/70" />
          <div className="mt-4 h-64 animate-pulse rounded-2xl bg-surface-high/70" />
        </main>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[62vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <LockKeyhole className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Masuk untuk melihat pesananmu</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-faint">
            Riwayat, pembayaran, tracking, dan kuitansi tersimpan di akunmu. Gunakan akun demo untuk mencoba.
          </p>
          <button type="button" onClick={openAuth} className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
            Masuk / Daftar
          </button>
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted">Tracking Pesanan</p>
            <h1 className="mt-0.5 text-[24px] font-extrabold tracking-[-0.03em] text-ink">Pesanan Saya</h1>
            <p className="mt-1 text-[11px] text-ink-faint">
              Semua order dari berbagai trip, status pembayaran, dan kuitansi dalam satu tempat.
            </p>
          </div>
          <Link href="/" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-[10.5px] font-bold text-white">
            <ShoppingBag className="h-3.5 w-3.5" /> Belanja Lagi <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[
            { label: "Order aktif", value: String(active), note: "termasuk menunggu pembayaran", tone: "brand" },
            { label: "Perlu tindakan", value: String(needAction), note: "pembayaran / ongkir", tone: needAction > 0 ? "amber" : "brand" },
            { label: "Total dana escrow", value: formatIDR(escrow), note: "pembayaran terkonfirmasi", tone: "brand" },
            { label: "Order selesai", value: String(orders.filter((order) => order.status === "COMPLETED").length), note: "kuitansi tersedia", tone: "brand" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line bg-card p-3 shadow-card">
              <p className="text-[8.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">{stat.label}</p>
              <p className={cn("tnum mt-1 text-lg font-extrabold", stat.tone === "amber" ? "text-amber-600" : "text-ink")}>{stat.value}</p>
              <p className="mt-0.5 text-[8.5px] text-ink-faint">{stat.note}</p>
            </div>
          ))}
        </div>

        {createdCodes.length > 0 && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="text-[11px] font-bold text-emerald-900">
                {createdCodes.length} pesanan berhasil dibuat
              </p>
              <p className="mt-0.5 text-[9.5px] text-emerald-800/75">
                {createdCodes.length > 1
                  ? "Karena item berasal dari beberapa trip, checkout memecahnya menjadi order terpisah. Bayar & unggah bukti per order."
                  : "Selesaikan pembayaran dan unggah bukti transfer dengan nominal + kode unik yang tepat."}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-line bg-card p-2 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            {TABS.map((entry) => {
              const count = entry.id === "all" ? orders.length : orders.filter((order) => tabFor(order) === entry.id).length;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setTab(entry.id)}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-3 py-1.5 text-[10.5px] font-semibold transition",
                    tab === entry.id ? "bg-brand text-white" : "text-ink-soft hover:bg-surface-low",
                  )}
                >
                  {entry.label}
                  <span className={cn("ml-1 rounded-full px-1 text-[8px] font-bold", tab === entry.id ? "bg-white/20" : "bg-surface-mid text-ink-faint")}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-surface-low px-2.5 py-1.5 sm:w-52">
            <Search className="h-3.5 w-3.5 text-ink-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari kode order / barang..."
              className="w-full bg-transparent text-[10px] outline-none placeholder:text-ink-muted"
            />
          </div>
        </div>

        <div className="mt-3 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-mid text-ink-faint">
                <ReceiptText className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink">Belum ada order di kategori ini</p>
              <p className="mt-1 max-w-sm text-xs text-ink-faint">
                {orders.length === 0
                  ? "Yuk mulai titip barang pertamamu. Pilih item dari trip yang sedang buka."
                  : "Coba pindah tab atau hapus kata kunci pencarian."}
              </p>
              {orders.length === 0 && (
                <Link href="/" className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">Jelajahi Etalase</Link>
              )}
            </div>
          ) : (
            filtered.map((order) => {
              const trip = state.trips.find((entry) => entry.id === order.tripId);
              const newOrder = createdCodes.includes(order.code);
              const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
              const ctas = CTA[order.status] ?? "Lacak Pesanan";
              return (
                <article
                  key={order.id}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-card shadow-card transition hover:border-line-strong",
                    newOrder ? "border-brand/50 ring-2 ring-teal-100" : "border-line",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-low/50 px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-card px-2 py-1 text-[10px] font-black tracking-wider text-brand ring-1 ring-line">#{order.code}</span>
                      <span className="inline-flex items-center gap-1 text-[9.5px] text-ink-soft">
                        {trip?.flag} {trip?.title}
                      </span>
                      <span className="hidden items-center gap-1 text-[8.5px] text-ink-muted sm:inline-flex">
                        <CalendarDays className="h-3 w-3" /> {formatDate(order.createdAt)}
                      </span>
                      {newOrder && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[8px] font-bold text-brand">
                          <Sparkles className="h-2.5 w-2.5" /> Baru
                        </span>
                      )}
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 4).map((item) => (
                        <div key={item.id} className="relative h-12 w-12 overflow-hidden rounded-lg border-2 border-white bg-surface-low shadow-sm">
                          <Image src={item.image} alt={item.nameSnapshot} fill sizes="48px" className="object-cover" />
                        </div>
                      ))}
                      {order.items.length > 4 && (
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-white bg-surface-mid text-[9px] font-bold text-ink-faint">
                          +{order.items.length - 4}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[11px] font-bold text-ink">
                        {order.items.map((item) => item.nameSnapshot).join(" · ")}
                      </p>
                      <p className="mt-0.5 text-[9px] text-ink-faint">
                        {itemCount} pcs · {order.items.length} SKU · {ORDER_STATUS_LABEL[order.status]}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[8.5px] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Truck className="h-2.5 w-2.5" /> {order.shipment.courier ?? (order.handoverMethod === "pickup" ? "Pickup hub" : "Kurir belum dipilih")}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-2.5 w-2.5" /> ETA {trip ? formatDateRange(trip.etaMin, trip.etaMax) : "—"}
                        </span>
                        {order.shippingCost ? (
                          <span className="inline-flex items-center gap-1">
                            <PackageCheck className="h-2.5 w-2.5" /> Ongkir {formatIDR(order.shippingCost)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                      <div className="text-right">
                        <p className="text-[8px] text-ink-muted">Total tagihan</p>
                        <p className="tnum text-[13px] font-extrabold text-ink">{formatIDR(order.total)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {order.receipt && (
                          <Link
                            href={`/orders/${order.code}/receipt`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-brand/40 hover:text-brand"
                            aria-label="Kuitansi"
                          >
                            <ReceiptText className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <Link
                          href={`/orders/${order.code}`}
                          className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-lg px-3 text-[9.5px] font-bold transition",
                            tabFor(order) === "action"
                              ? "bg-amber-600 text-white hover:bg-amber-700"
                              : "bg-brand text-white hover:bg-brand-deep",
                          )}
                        >
                          {ctas} <ChevronRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Escrow aman", text: "Dana ditahan sampai barang lolos sortir." },
            { icon: ReceiptText, title: "Kuitansi digital", text: "Setiap pembayaran terbit kuitansi bernomor." },
            { icon: Truck, title: "Tracking 7 tahap", text: "Status per item dan resi domestik transparan." },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-2 rounded-xl border border-line bg-card p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <item.icon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[10px] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[8.5px] leading-relaxed text-ink-faint">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
