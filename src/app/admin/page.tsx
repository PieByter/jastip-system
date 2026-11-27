"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Banknote,
  Calculator,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Filter,
  FolderOpen,
  PackageCheck,
  Plane,
  Printer,
  ReceiptText,
  RefreshCcw,
  Scale,
  Search,
  Settings2,
  Truck,
  XCircle,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatForeign, formatIDR, formatNumber, formatTime } from "@/lib/format";
import { Modal, cn } from "@/components/ui";
import { AdminShell } from "@/components/admin/admin-shell";
import { FULFILLMENT_LABEL, TRIP_STATUS_LABEL } from "@/lib/status";
import type { FulfillmentStatus, Order, OrderItem, Payment } from "@/lib/types";

const ACTIVE_ORDER_STATUSES = ["PAID", "PURCHASING", "IN_TRANSIT", "ARRIVED"];

const FULFILLMENT_OPTIONS: FulfillmentStatus[] = ["pending", "purchased", "substituted", "unavailable"];

const FULFILLMENT_STYLE: Record<FulfillmentStatus, { dot: string; text: string; bg: string }> = {
  pending: { dot: "bg-slate-400", text: "text-ink-faint", bg: "bg-surface-low" },
  purchased: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  substituted: { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
  unavailable: { dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50" },
};

type Row = {
  key: string;
  itemId: string;
  variantLabel?: string;
  name: string;
  image: string;
  store: string;
  city: string;
  sku: string;
  weight: number;
  totalQty: number;
  buyers: string[];
  orderCount: number;
  statuses: Record<FulfillmentStatus, number>;
  status: FulfillmentStatus;
  orders: Array<{ order: Order; item: OrderItem }>;
};

type QueueEntry = { order: Order; payment: Payment };

export default function AdminPage() {
  const {
    state,
    setFulfillmentByItem,
    updateOrderItemActual,
    allocateShortage,
    setTripInTransit,
    confirmPayment,
    rejectPayment,
    setShipping,
    markShipped,
    markDelivered,
    notify,
  } = useJastip();

  const trip = state.trips.find((entry) => entry.id === "trp-tyo") ?? state.trips[0];
  const [storeFilter, setStoreFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [statusMenu, setStatusMenu] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<Row | null>(null);
  const [allocationRow, setAllocationRow] = useState<Row | null>(null);
  const [allocationQty, setAllocationQty] = useState("0");
  const [rateOpen, setRateOpen] = useState(false);
  const [actualRate, setActualRate] = useState(String(trip.fxRate));
  const [queueIndex, setQueueIndex] = useState(0);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [shippingCode, setShippingCode] = useState("");
  const [courier, setCourier] = useState("JNE Reguler");
  const [shippingCost, setShippingCost] = useState("18000");
  const [resi, setResi] = useState("");
  const [shippingNote, setShippingNote] = useState("");
  const [calcJpy, setCalcJpy] = useState("1500");
  const [calcTitle, setCalcTitle] = useState("Kalkulator Cepat Jastip");

  const paidOrders = useMemo(
    () => state.orders.filter((order) => order.tripId === trip.id && ACTIVE_ORDER_STATUSES.includes(order.status)),
    [state.orders, trip.id],
  );

  const rows = useMemo(() => {
    const map = new Map<string, Row>();
    for (const order of paidOrders) {
      for (const item of order.items) {
        const rowKey = `${item.itemId}::${item.variantLabel ?? "default"}`;
        const existing =
          map.get(rowKey) ??
          {
            key: rowKey,
            itemId: item.itemId,
            variantLabel: item.variantLabel,
            name: item.nameSnapshot,
            image: item.image,
            store: item.store,
            city: item.country,
            sku: item.itemId.replace("itm-", "TGO-").toUpperCase(),
            weight: item.weightKg,
            totalQty: 0,
            buyers: [],
            orderCount: 0,
            statuses: { pending: 0, purchased: 0, substituted: 0, unavailable: 0 },
            status: "pending" as FulfillmentStatus,
            orders: [],
          };
        existing.totalQty += item.qty;
        existing.orderCount += 1;
        if (!existing.buyers.includes(order.buyerName)) existing.buyers.push(order.buyerName);
        existing.statuses[item.fulfillmentStatus] += item.qty;
        existing.orders.push({ order, item });
        const allPurchased = existing.statuses.purchased + existing.statuses.substituted === existing.totalQty;
        const allUnavailable = existing.statuses.unavailable === existing.totalQty;
        existing.status = allUnavailable
          ? "unavailable"
          : allPurchased
            ? "purchased"
            : existing.statuses.substituted > 0
              ? "substituted"
              : "pending";
        map.set(rowKey, existing);
      }
    }
    return Array.from(map.values());
  }, [paidOrders]);

  const stores = Array.from(new Set(rows.map((row) => row.store)));
  const filteredRows = rows.filter((row) => {
    if (storeFilter !== "all" && row.store !== storeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return [row.name, row.store, row.sku, ...row.buyers].some((value) => value.toLowerCase().includes(q));
    }
    return true;
  });

  const totalQty = rows.reduce((sum, row) => sum + row.totalQty, 0);
  const resolvedQty = rows.reduce((sum, row) => sum + row.statuses.purchased + row.statuses.substituted + row.statuses.unavailable, 0);
  const purchasedQty = rows.reduce((sum, row) => sum + row.statuses.purchased + row.statuses.substituted, 0);
  const pendingQty = totalQty - resolvedQty;
  const progress = totalQty > 0 ? Math.round((purchasedQty / totalQty) * 100) : 0;
  const allResolved = pendingQty === 0 && totalQty > 0;

  const queue: QueueEntry[] = useMemo(() => {
    const entries: QueueEntry[] = [];
    for (const order of state.orders) {
      for (const payment of order.payments) {
        if (payment.status === "submitted") entries.push({ order, payment });
      }
    }
    return entries.sort((a, b) => new Date(a.payment.submittedAt ?? 0).getTime() - new Date(b.payment.submittedAt ?? 0).getTime());
  }, [state.orders]);

  useEffect(() => {
    if (queueIndex > Math.max(0, queue.length - 1)) setQueueIndex(Math.max(0, queue.length - 1));
  }, [queue.length, queueIndex]);

  const currentQueue = queue[queueIndex];

  const shippingOrders = state.orders
    .filter((order) => ["ARRIVED", "AWAITING_SHIPPING_PAYMENT", "READY_TO_HANDOVER", "SHIPPED"].includes(order.status))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const selectedShipping = shippingOrders.find((order) => order.code === shippingCode) ?? shippingOrders[0];

  useEffect(() => {
    if (selectedShipping && !shippingCode) {
      setShippingCode(selectedShipping.code);
      setShippingCost(String(selectedShipping.shippingCost ?? 18000));
      setResi(selectedShipping.shipment.trackingNo ?? "");
      setCourier(selectedShipping.shipment.courier ?? "JNE Reguler");
      setShippingNote(selectedShipping.shipment.costNote ?? "");
    }
  }, [selectedShipping, shippingCode]);

  const selectShipping = (code: string) => {
    setShippingCode(code);
    const order = shippingOrders.find((entry) => entry.code === code);
    setShippingCost(String(order?.shippingCost ?? 18000));
    setResi(order?.shipment.trackingNo ?? "");
    setCourier(order?.shipment.courier ?? "JNE Reguler");
    setShippingNote(order?.shipment.costNote ?? "");
  };

  const abnormalWeight = rows.some((row) => row.weight > 1);

  const handleConfirm = () => {
    if (!currentQueue) return;
    confirmPayment(currentQueue.order.code, currentQueue.payment.type);
    setRejectOpen(false);
    setRejectReason("");
  };

  const handleReject = () => {
    if (!currentQueue) return;
    if (!rejectReason.trim()) {
      notify("Alasan penolakan wajib diisi.", "Buyer akan melihat alasan ini di halaman tracking.");
      return;
    }
    rejectPayment(currentQueue.order.code, currentQueue.payment.type, rejectReason.trim());
    setRejectOpen(false);
    setRejectReason("");
  };

  const saveShipping = () => {
    if (!selectedShipping) return;
    if (selectedShipping.status === "READY_TO_HANDOVER") {
      if (!resi.trim()) {
        notify("Nomor resi wajib diisi sebelum menandai dikirim.");
        return;
      }
      markShipped(selectedShipping.code, courier, resi.trim());
      return;
    }
    if (selectedShipping.status === "SHIPPED") {
      markDelivered(selectedShipping.code);
      return;
    }
    const cost = Number(shippingCost.replace(/[^\d]/g, ""));
    if (!cost && selectedShipping.handoverMethod !== "pickup") {
      notify("Nominal ongkir wajib diisi.");
      return;
    }
    setShipping(selectedShipping.code, {
      cost,
      courier,
      trackingNo: resi || undefined,
      note: shippingNote,
      method: selectedShipping.handoverMethod,
    });
  };

  const actionLabel =
    selectedShipping?.status === "READY_TO_HANDOVER"
      ? "Tandai Dikirim (Resi)"
      : selectedShipping?.status === "SHIPPED"
        ? "Tandai Diterima (DELIVERED)"
        : "Simpan Ongkir & Tagih Buyer";

  const calcIdr = (Number(calcJpy.replace(/[^\d]/g, "")) || 0) * trip.fxRate * 1.05;
  const queuePaymentLabel = currentQueue?.payment.type === "shipping" ? "Ongkir Domestik" : "Titipan Barang";

  return (
    <AdminShell>
          {/* Batch header */}
          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-2xl">
                  {trip.flag}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[17px] font-extrabold tracking-tight text-ink">{trip.title}</h1>
                    <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-brand">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                      {trip.status === "open" ? "Purchasing Queue Active" : TRIP_STATUS_LABEL[trip.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-[9.5px] text-ink-faint">
                    Shopper Ops ID: #SHP-JPN-2601 · Cutoff {formatDate(trip.orderCutoffAt)} · {trip.city}, {trip.country}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <div>
                      <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Total Pemesanan Paid</p>
                      <p className="tnum text-base font-extrabold text-ink">
                        {paidOrders.length} <span className="text-[9px] font-semibold text-ink-faint">Order</span>
                      </p>
                    </div>
                    <div className="h-8 w-px bg-line" />
                    <div>
                      <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Nilai Barang (Overseas)</p>
                      <p className="tnum text-base font-extrabold text-ink">
                        {formatForeign(
                          paidOrders.reduce((sum, order) => sum + order.items.reduce((total, item) => total + item.priceForeign * item.qty, 0), 0),
                          trip.fxCurrency,
                        )}
                        <span className="ml-1 text-[9px] font-medium text-ink-faint">
                          ({formatIDR(paidOrders.reduce((sum, order) => sum + order.total, 0))})
                        </span>
                      </p>
                    </div>
                    <div className="h-8 w-px bg-line" />
                    <div className="min-w-[160px] flex-1">
                      <div className="flex items-center justify-between text-[8.5px]">
                        <span className="font-bold uppercase tracking-wider text-ink-muted">Progress Belanja</span>
                        <span className="tnum font-bold text-brand">{purchasedQty} / {totalQty} item ({progress}%)</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-mid">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand to-emerald-500 transition-all" style={{ width: `${progress}%` }} />
                      </div>
                      <p className="mt-1 text-[8px] text-ink-muted">{resolvedQty} item ter-resolve · {pendingQty} item belum dicentang</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-card text-amber-600 ring-1 ring-amber-200">
                  <Banknote className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-[8.5px] font-bold uppercase tracking-wider text-amber-700">Verifikasi Bukti Transfer</p>
                  <p className="text-[15px] font-extrabold leading-tight text-ink">
                    {queue.length} Order
                  </p>
                  <p className="text-[8px] text-amber-800/70">Menunggu review pencocokan 3-digit</p>
                </div>
                <button
                  type="button"
                  onClick={() => document.getElementById("review-queue")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className="ml-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[9px] font-bold text-white hover:bg-amber-700"
                >
                  Review Sekarang
                </button>
              </div>
            </div>
          </section>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-4">
              <section className="rounded-2xl border border-line bg-card shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">
                      <Filter className="h-3 w-3" /> Filter Toko
                    </span>
                    <button
                      type="button"
                      onClick={() => setStoreFilter("all")}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[9px] font-bold transition",
                        storeFilter === "all" ? "bg-brand text-white" : "bg-surface-mid text-ink-soft hover:bg-surface-high",
                      )}
                    >
                      Semua ({rows.length})
                    </button>
                    {stores.map((store) => {
                      const count = rows.filter((row) => row.store === store).length;
                      return (
                        <button
                          key={store}
                          type="button"
                          onClick={() => setStoreFilter(store)}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[9px] font-semibold transition",
                            storeFilter === store ? "bg-brand text-white" : "bg-surface-mid text-ink-soft hover:bg-surface-high",
                          )}
                        >
                          {store} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 text-[9px]">
                    <div className="flex items-center gap-1.5 rounded-lg bg-surface-mid px-2 py-1">
                      <Search className="h-2.5 w-2.5 text-ink-muted" />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Cari item / buyer"
                        className="w-28 bg-transparent text-[9px] outline-none placeholder:text-ink-muted"
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-surface-mid px-2 py-1 text-ink-soft">
                      <RefreshCcw className="h-2.5 w-2.5 text-brand" /> Live rate: 1 {trip.fxCurrency} = {formatIDR(trip.fxRate)}
                    </span>
                    <button type="button" onClick={() => setRateOpen(true)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:text-brand" aria-label="Input kurs aktual">
                      <Settings2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left">
                    <thead>
                      <tr className="border-b border-line bg-surface-low/70 text-[8px] uppercase tracking-wider text-ink-muted">
                        <th className="w-[90px] px-3 py-2.5 font-bold">Status</th>
                        <th className="px-2 py-2.5 font-bold">Foto &amp; Nama Barang</th>
                        <th className="w-[130px] px-2 py-2.5 font-bold">Toko / Lokasi</th>
                        <th className="w-[70px] px-2 py-2.5 text-center font-bold">Target</th>
                        <th className="w-[54px] px-2 py-2.5 text-right font-bold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-14 text-center">
                            <p className="text-[11px] font-bold text-ink">Belum ada baris belanja</p>
                            <p className="mt-1 text-[9.5px] text-ink-faint">
                              Konfirmasi pembayaran buyer terlebih dahulu agar item masuk matriks belanja.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row, rowIndex) => {
                          const style = FULFILLMENT_STYLE[row.status];
                          return (
                            <tr key={row.key} className={cn("border-b border-line/70 transition hover:bg-surface-low/70", rowIndex % 2 === 1 && "bg-surface-low/25")}>
                              <td className="px-3 py-2.5">
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() => setStatusMenu((current) => (current === row.key ? null : row.key))}
                                    className={cn("inline-flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[8.5px] font-bold", style.bg, style.text)}
                                  >
                                    <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                                    <span className="truncate">{FULFILLMENT_LABEL[row.status]}</span>
                                    <ChevronDown className="ml-auto h-2.5 w-2.5 shrink-0 opacity-60" />
                                  </button>
                                  {statusMenu === row.key && (
                                    <>
                                      <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Tutup menu" onClick={() => setStatusMenu(null)} />
                                      <div className="absolute left-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-lg border border-line bg-card p-1 shadow-float">
                                        {FULFILLMENT_OPTIONS.map((option) => (
                                          <button
                                            key={option}
                                            type="button"
                                            onClick={() => {
                                              setFulfillmentByItem(trip.id, row.itemId, option, row.variantLabel);
                                              setStatusMenu(null);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[9px] font-semibold text-ink-soft hover:bg-surface-low"
                                          >
                                            <span className={cn("h-1.5 w-1.5 rounded-full", FULFILLMENT_STYLE[option].dot)} />
                                            {FULFILLMENT_LABEL[option]}
                                            {row.status === option && <Check className="ml-auto h-3 w-3 text-brand" />}
                                          </button>
                                        ))}
                                      </div>
                                    </>
                                  )}
                                </div>
                                <div className="mt-1 flex gap-0.5">
                                  {FULFILLMENT_OPTIONS.map((option) => (
                                    <span key={option} className={cn("h-0.5 flex-1 rounded-full", row.statuses[option] > 0 ? FULFILLMENT_STYLE[option].dot : "bg-surface-mid")} />
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-mid ring-1 ring-line">
                                    <Image src={row.image} alt="" fill sizes="44px" className={cn("object-cover", row.status === "unavailable" && "grayscale")} />
                                  </div>
                                  <div className="min-w-0">
                                    <p className={cn("line-clamp-1 text-[10.5px] font-bold text-ink", row.status === "unavailable" && "line-through decoration-rose-300")}>
                                      {row.name}
                                    </p>
                                    <p className="mt-0.5 text-[8px] text-ink-muted">
                                      SKU: {row.sku} · {row.weight} kg/pc{row.variantLabel ? ` · ${row.variantLabel}` : ""}
                                    </p>
                                    <p className="mt-0.5 text-[8px] text-ink-faint">
                                      {row.orderCount} order · {row.buyers.slice(0, 2).join(", ")}
                                      {row.buyers.length > 2 ? ` +${row.buyers.length - 2}` : ""}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-2 py-2.5">
                                <p className="text-[9px] font-semibold text-ink">{row.store}</p>
                                <p className="text-[8px] text-ink-muted">{row.city === "Jepang" ? "Tokyo" : row.city}</p>
                              </td>
                              <td className="px-2 py-2.5 text-center">
                                <span className="tnum inline-flex min-w-8 justify-center rounded-md border border-line bg-card px-2 py-1 text-[10px] font-extrabold text-ink">
                                  {row.totalQty}
                                </span>
                                <p className="tnum mt-0.5 text-[7.5px] text-ink-muted">
                                  aktual {row.orders.reduce((sum, entry) => sum + (entry.item.purchasedQty ?? 0), 0)}
                                </p>
                              </td>
                              <td className="px-2 py-2.5 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAllocationRow(row);
                                      setAllocationQty(String(row.totalQty));
                                    }}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-amber-300 hover:text-amber-600"
                                    aria-label="Alokasi kekurangan"
                                    title="Alokasi kekurangan stok"
                                  >
                                    <Scale className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDetailRow(row)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-brand/40 hover:text-brand"
                                    aria-label="Detail baris"
                                  >
                                    <FolderOpen className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Aksi Global:</span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[9px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
                    >
                      <Printer className="h-3 w-3" /> Export Checklist PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setRateOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[9px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
                    >
                      <Banknote className="h-3 w-3" /> Input Kurs Aktual Nota
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!allResolved || trip.status === "in_transit" || trip.status === "arrived" || trip.status === "completed"}
                    onClick={() => setTripInTransit(trip.id)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-[10px] font-bold transition",
                      allResolved && trip.status === "open"
                        ? "bg-brand text-white hover:bg-brand-deep"
                        : "cursor-not-allowed bg-surface-mid text-ink-muted",
                    )}
                  >
                    <Plane className="h-3.5 w-3.5" />
                    {trip.status === "in_transit" ? "Trip Sudah IN_TRANSIT" : `Update Status Trip ke IN_TRANSIT (${pendingQty} belum resolve)`}
                  </button>
                </div>
              </section>

              {/* Shipping & resi */}
              <section className="rounded-2xl border border-line bg-card shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                      <Truck className="h-4 w-4 text-brand" /> Input Ongkir &amp; Resi Domestik (SH-3)
                    </h2>
                    <p className="mt-0.5 text-[8.5px] text-ink-faint">
                      Akses cepat penagihan ongkir aktual &amp; input nomor resi kurir paket berstatus ARRIVED di Jakarta.
                    </p>
                  </div>
                  <span className="rounded-lg bg-surface-mid px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-ink-faint">
                    Batch: {trip.status === "arrived" ? "ARRIVED" : "Arrived ready"}
                  </span>
                </div>
                {shippingOrders.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[10px] text-ink-faint">
                    Belum ada order yang tiba di Jakarta Hub. Ongkir bisa diinput setelah status ARRIVED.
                  </div>
                ) : (
                  <div className="px-4 py-3">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <label className="text-[8.5px] font-semibold text-ink-muted sm:col-span-3">
                        Pilih No. Pesanan
                        <select
                          value={selectedShipping?.code ?? ""}
                          onChange={(event) => selectShipping(event.target.value)}
                          className="mt-1 h-9 w-full rounded-lg border border-line bg-card px-2 text-[9.5px] font-semibold text-ink outline-none focus:border-brand"
                        >
                          {shippingOrders.map((order) => (
                            <option key={order.id} value={order.code}>
                              #{order.code} · {order.buyerName} ({order.status})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[8.5px] font-semibold text-ink-muted">
                        Ekspedisi
                        <select
                          value={courier}
                          onChange={(event) => setCourier(event.target.value)}
                          className="mt-1 h-9 w-full rounded-lg border border-line bg-card px-2 text-[9.5px] text-ink outline-none focus:border-brand"
                        >
                          {["JNE Reguler", "JNE YES", "SiCepat", "J&T Express", "Gojek Instant", "Grab Same-Day", "Ambil di Hub"].map((entry) => (
                            <option key={entry}>{entry}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[8.5px] font-semibold text-ink-muted">
                        Ongkir Aktual (Rp)
                        <input
                          value={shippingCost}
                          onChange={(event) => setShippingCost(event.target.value)}
                          inputMode="numeric"
                          className="tnum mt-1 h-9 w-full rounded-lg border border-line px-2 text-[9.5px] font-semibold outline-none focus:border-brand"
                        />
                      </label>
                      <label className="text-[8.5px] font-semibold text-ink-muted">
                        Nomor Resi / AWB
                        <input
                          value={resi}
                          onChange={(event) => setResi(event.target.value)}
                          placeholder="Contoh: JNE-8821-0912"
                          className="mt-1 h-9 w-full rounded-lg border border-line px-2 text-[9.5px] outline-none focus:border-brand"
                        />
                      </label>
                    </div>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <input
                        value={shippingNote}
                        onChange={(event) => setShippingNote(event.target.value)}
                        placeholder="Catatan biaya (asuransi, bubble wrap, berat volumetrik...)"
                        className="h-8 w-full max-w-md rounded-lg border border-line px-2.5 text-[9px] outline-none focus:border-brand"
                      />
                      <button
                        type="button"
                        onClick={saveShipping}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 text-[9.5px] font-bold text-white hover:bg-brand-deep"
                      >
                        <Check className="h-3.5 w-3.5" /> {actionLabel}
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {selectedShipping && (
                        <span className="inline-flex items-center gap-1 text-[8.5px] text-ink-faint">
                          <PackageCheck className="h-3 w-3 text-brand" />
                          {selectedShipping.buyerName} · {selectedShipping.items.reduce((sum, item) => sum + item.weightKg * item.qty, 0).toFixed(2)} kg ·{" "}
                          {selectedShipping.handoverMethod === "pickup" ? "Pickup (gratis ongkir)" : "Kurir"}
                        </span>
                      )}
                      {selectedShipping?.payments.find((payment) => payment.type === "shipping")?.status === "submitted" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[8px] font-bold text-amber-700">Bukti ongkir menunggu verifikasi</span>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Right rail */}
            <aside className="space-y-4">
              <section id="review-queue" className="scroll-mt-20 overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                <div className="flex items-center justify-between border-b border-line bg-surface-low/60 px-4 py-3">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                      <ReceiptText className="h-4 w-4 text-amber-600" /> Antrean Review Pembayaran
                    </h2>
                    <p className="mt-0.5 text-[8.5px] text-ink-faint">Cocokkan nominal + 3 digit kode unik sebelum approve.</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-amber-700">
                    {queue.length} dari {queue.length + paidOrders.length}
                  </span>
                </div>

                {!currentQueue ? (
                  <div className="flex flex-col items-center px-4 py-8 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <CheckCheck className="h-5 w-5" />
                    </span>
                    <p className="mt-2 text-[11px] font-bold text-ink">Antrean bersih</p>
                    <p className="mt-1 text-[9px] leading-relaxed text-ink-faint">
                      Tidak ada bukti pembayaran menunggu. Pesanan baru akan muncul otomatis di sini.
                    </p>
                  </div>
                ) : (
                  <div className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-black tracking-wide text-brand">#{currentQueue.order.code}</p>
                        <p className="mt-0.5 text-[10.5px] font-bold text-ink">{currentQueue.order.buyerName}</p>
                        <p className="text-[8.5px] text-ink-faint">
                          {queuePaymentLabel} · Metode: Transfer Manual {currentQueue.payment.bank ?? "BCA"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-semibold uppercase tracking-wider text-ink-muted">Paid At</p>
                        <p className="tnum text-[9px] font-bold text-ink">
                          {currentQueue.payment.submittedAt ? formatTime(currentQueue.payment.submittedAt) : "—"}
                        </p>
                        {currentQueue.payment.transferTime && (
                          <p className="tnum text-[8px] text-ink-faint">Bukti: {currentQueue.payment.transferTime}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5 rounded-xl bg-surface-low px-3 py-2.5 text-[9.5px]">
                      <div className="flex justify-between text-ink-soft">
                        <span>{currentQueue.payment.type === "items" ? "Subtotal tagihan" : "Total tagihan barang"}</span>
                        <span className="tnum font-semibold">
                          {formatIDR(currentQueue.payment.type === "items" ? currentQueue.order.subtotal + currentQueue.order.feeTotal : currentQueue.order.total)}
                        </span>
                      </div>
                      <div className="flex justify-between text-ink-soft">
                        <span>{currentQueue.payment.type === "items" ? "Kode unik 3 digit" : "Nominal ongkir"}</span>
                        <span className="tnum font-semibold text-amber-700">
                          {currentQueue.payment.type === "items" ? `+${currentQueue.order.uniqueCode}` : formatIDR(currentQueue.payment.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-dashed border-line pt-1.5">
                        <span className="font-bold text-ink">Total wajib ditransfer</span>
                        <span className="tnum text-[13px] font-extrabold text-brand">{formatIDR(currentQueue.payment.amount)}</span>
                      </div>
                    </div>

                    <p className="mt-2.5 text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Foto bukti transfer pelanggan</p>
                    <div className="mx-auto mt-1.5 w-full max-w-[340px] overflow-hidden rounded-xl border border-line bg-surface-mid">
                      {currentQueue.payment.proofUrl ? (
                        <a href={currentQueue.payment.proofUrl} target="_blank" rel="noreferrer" className="relative block h-64 w-full">
                          <Image
                            src={currentQueue.payment.proofUrl}
                            alt="Bukti transfer"
                            fill
                            sizes="340px"
                            unoptimized={currentQueue.payment.proofUrl.startsWith("data:")}
                            className="object-contain"
                          />
                        </a>
                      ) : (
                        <div className="flex h-64 items-center justify-center text-[9px] text-ink-muted">
                          Bukti belum diunggah
                        </div>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[8px] text-ink-faint">
                      <span>{currentQueue.payment.sender ?? currentQueue.order.buyerName}</span>
                      <span>Ref: {currentQueue.payment.id.slice(-8).toUpperCase()}</span>
                    </div>

                    {rejectOpen ? (
                      <div className="mt-2.5">
                        <textarea
                          value={rejectReason}
                          onChange={(event) => setRejectReason(event.target.value)}
                          rows={2}
                          placeholder="Alasan penolakan (wajib): nominal tidak cocok, bukti buram, rekening bukan escrow..."
                          className="w-full rounded-lg border border-line px-2.5 py-2 text-[9.5px] outline-none focus:border-rose-400"
                        />
                        <div className="mt-1.5 flex gap-1.5">
                          <button type="button" onClick={() => setRejectOpen(false)} className="h-8 flex-1 rounded-lg border border-line text-[9px] font-bold text-ink-soft">
                            Batal
                          </button>
                          <button type="button" onClick={handleReject} className="h-8 flex-1 rounded-lg bg-rose-600 text-[9px] font-bold text-white">
                            Tolak &amp; Kembalikan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-1.5">
                        <button
                          type="button"
                          onClick={handleConfirm}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2.5 text-[10px] font-bold text-white shadow-sm hover:bg-brand-deep"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Konfirmasi Pembayaran (Cocok {formatIDR(currentQueue.payment.amount)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectOpen(true)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-3 py-2 text-[9.5px] font-bold text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Tolak dengan Alasan...
                        </button>
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[8.5px]">
                      <button
                        type="button"
                        disabled={queueIndex === 0}
                        onClick={() => setQueueIndex((index) => Math.max(0, index - 1))}
                        className="inline-flex items-center gap-0.5 font-semibold text-ink-faint disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3 w-3" /> Sebelumnya
                      </button>
                      <span className="text-ink-muted">
                        {queueIndex + 1}/{queue.length} menunggu
                      </span>
                      <button
                        type="button"
                        disabled={queueIndex >= queue.length - 1}
                        onClick={() => setQueueIndex((index) => Math.min(queue.length - 1, index + 1))}
                        className="inline-flex items-center gap-0.5 font-semibold text-ink-faint disabled:opacity-40"
                      >
                        Berikutnya <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                      <Calculator className="h-4 w-4 text-brand" /> {calcTitle}
                    </h2>
                    <p className="mt-0.5 text-[8.5px] text-ink-faint">Konversi cepat sebelum input ke nota shopper.</p>
                  </div>
                  <span className="rounded-lg bg-brand-soft px-2 py-1 text-[8px] font-bold text-brand">{trip.fxCurrency}</span>
                </div>
                <div className="mt-3 grid grid-cols-[1fr_1fr] gap-2">
                  <label className="text-[8.5px] font-semibold text-ink-muted">
                    Harga Overseas
                    <div className="mt-1 flex h-9 items-center gap-1 rounded-lg border border-line px-2">
                      <span className="text-[9px] font-bold text-ink-faint">¥</span>
                      <input
                        value={calcJpy}
                        onChange={(event) => setCalcJpy(event.target.value)}
                        inputMode="numeric"
                        className="tnum w-full bg-transparent text-[10px] font-semibold outline-none"
                      />
                    </div>
                  </label>
                  <label className="text-[8.5px] font-semibold text-ink-muted">
                    Hasil IDR (+markup 5%)
                    <div className="mt-1 flex h-9 items-center gap-1 rounded-lg bg-teal-50 px-2 ring-1 ring-teal-100">
                      <span className="text-[9px] font-bold text-brand/70">Rp</span>
                      <span className="tnum truncate text-[10px] font-extrabold text-brand">{formatNumber(Math.round(calcIdr))}</span>
                    </div>
                  </label>
                </div>
                <p className="mt-2 text-[8px] leading-relaxed text-ink-muted">
                  Kurs trip 1 {trip.fxCurrency} = {formatIDR(trip.fxRate)}. Markup jastip 5% + pajak masuk standar.
                  Angka final tetap mengikuti nota aktual shopper.
                </p>
              </section>

              <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold text-ink">
                  <CircleAlert className="h-3.5 w-3.5 text-amber-600" /> Kontrol Kualitas Batch
                </h2>
                <div className="mt-2 space-y-1.5 text-[9px]">
                  <div className="flex items-center justify-between rounded-lg bg-surface-low px-2.5 py-1.5">
                    <span className="text-ink-faint">Baris belum resolve</span>
                    <span className="tnum font-bold text-ink">{pendingQty} item</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-surface-low px-2.5 py-1.5">
                    <span className="text-ink-faint">Bukti transfer antre</span>
                    <span className="tnum font-bold text-amber-700">{queue.length} order</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-surface-low px-2.5 py-1.5">
                    <span className="text-ink-faint">Validasi berat koper</span>
                    <span className={cn("font-bold", abnormalWeight ? "text-amber-700" : "text-emerald-700")}>
                      {abnormalWeight ? "Perlu cek volumetrik" : "Normal"}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-[8px] leading-relaxed text-ink-muted">
                  Tombol IN_TRANSIT aktif hanya jika semua baris berstatus purchased, substituted, atau unavailable.
                </p>
              </section>
            </aside>
          </div>

      {/* Row detail modal */}
      <Modal open={Boolean(detailRow)} onClose={() => setDetailRow(null)} className="sm:max-w-lg" labelledBy="row-detail-title">
        {detailRow && (
          <div className="p-6 pt-10 sm:pt-8">
            <div className="flex items-center gap-2.5">
              <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-surface-mid">
                <Image src={detailRow.image} alt="" fill sizes="48px" className="object-cover" />
              </div>
              <div>
                <h2 id="row-detail-title" className="text-sm font-extrabold text-ink">
                  {detailRow.name}{detailRow.variantLabel ? ` — ${detailRow.variantLabel}` : ""}
                </h2>
                <p className="mt-0.5 text-[9px] text-ink-faint">{detailRow.store} · {detailRow.sku}</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {FULFILLMENT_OPTIONS.map((option) => (
                <div key={option} className="rounded-lg border border-line px-2 py-1.5 text-center">
                  <p className={cn("tnum text-sm font-extrabold", FULFILLMENT_STYLE[option].text)}>{detailRow.statuses[option]}</p>
                  <p className="text-[7px] font-semibold uppercase tracking-wider text-ink-muted">{FULFILLMENT_LABEL[option]}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Rincian per order</p>
            <div className="mt-1.5 max-h-72 space-y-1.5 overflow-y-auto">
              {detailRow.orders.map(({ order, item }) => (
                <ActualLineRow
                  key={item.id}
                  orderCode={order.code}
                  buyerName={order.buyerName}
                  item={item}
                  onSave={(input) => updateOrderItemActual(order.code, item.id, input)}
                />
              ))}
            </div>
            <p className="mt-3 text-[8.5px] leading-relaxed text-ink-muted">
              Isi qty aktual dan harga aktual per baris. Jika qty aktual kurang dari qty pesanan, status berubah menjadi
              substituted/unavailable dan refund diselesaikan lewat Klaim &amp; Refund. Alokasi FIFO tersedia dari tombol
              timbangan di tabel.
            </p>
          </div>
        )}
      </Modal>

      {/* Shortage allocation modal */}
      <Modal open={Boolean(allocationRow)} onClose={() => setAllocationRow(null)} className="sm:max-w-lg" labelledBy="allocation-title">
        {allocationRow && (
          <div className="p-6 pt-10 sm:pt-8">
            <div className="flex items-center gap-2.5">
              <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-surface-mid">
                <Image src={allocationRow.image} alt="" fill sizes="40px" className="object-cover" />
              </div>
              <div>
                <h2 id="allocation-title" className="text-sm font-extrabold text-ink">Alokasi Kekurangan Stok</h2>
                <p className="mt-0.5 text-[9px] text-ink-faint">
                  {allocationRow.name}{allocationRow.variantLabel ? ` · ${allocationRow.variantLabel}` : ""} · target {allocationRow.totalQty} pcs
                </p>
              </div>
            </div>
            <label className="mt-3 block text-[9px] font-bold text-ink">Stok aktual yang berhasil dibeli</label>
            <input
              value={allocationQty}
              onChange={(event) => setAllocationQty(event.target.value)}
              inputMode="numeric"
              className="tnum mt-1 h-10 w-full rounded-xl border border-line bg-card px-3 text-sm font-bold outline-none focus:border-brand"
            />
            <p className="mt-1 text-[8.5px] leading-relaxed text-ink-muted">
              Alokasi otomatis FIFO berdasarkan waktu pembayaran. Baris yang tidak kebagian ditandai dan perlu refund
              manual.
            </p>
            <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
              {allocationPreview(allocationRow, Number(allocationQty.replace(/[^\d]/g, "")) || 0).map((entry) => (
                <div key={entry.item.id} className="flex items-center gap-2 rounded-lg bg-surface-low px-2.5 py-2 text-[8.5px]">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">#{entry.order.code} · {entry.order.buyerName}</p>
                    <p className="text-ink-faint">Pesan {entry.item.qty} pcs · dialokasikan {entry.allocated} pcs</p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase",
                      entry.allocated <= 0
                        ? "bg-rose-100 text-rose-700"
                        : entry.allocated >= entry.item.qty
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700",
                    )}
                  >
                    {entry.allocated <= 0 ? "unavailable" : entry.allocated >= entry.item.qty ? "purchased" : "partial"}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setAllocationRow(null)} className="h-10 flex-1 rounded-xl border border-line text-[10px] font-bold text-ink-soft">
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  allocateShortage(trip.id, allocationRow.itemId, allocationRow.variantLabel, Number(allocationQty.replace(/[^\d]/g, "")) || 0);
                  setAllocationRow(null);
                }}
                className="h-10 flex-1 rounded-xl bg-amber-600 text-[10px] font-bold text-white"
              >
                Simpan Alokasi FIFO
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Rate modal */}
      <Modal open={rateOpen} onClose={() => setRateOpen(false)} className="sm:max-w-md" labelledBy="rate-title">
        <div className="p-6 pt-10 sm:pt-8">
          <h2 id="rate-title" className="text-base font-extrabold text-ink">Input Kurs Aktual Nota</h2>
          <p className="mt-1 text-[10px] leading-relaxed text-ink-faint">
            Kurs trip terkunci {formatIDR(trip.fxRate)} per {trip.fxCurrency}. Kurs aktual nota hanya dipakai untuk
            rekonsiliasi internal; order buyer tidak berubah.
          </p>
          <label className="mt-3 block text-[9px] font-bold text-ink">Kurs aktual (IDR per {trip.fxCurrency})</label>
          <input
            value={actualRate}
            onChange={(event) => setActualRate(event.target.value)}
            inputMode="decimal"
            className="tnum mt-1 h-10 w-full rounded-xl border border-line px-3 text-sm font-bold outline-none focus:border-brand"
          />
          <div className="mt-2 flex items-center justify-between rounded-lg bg-surface-low px-3 py-2 text-[9px]">
            <span className="text-ink-faint">Selisih vs kurs trip</span>
            <span className={cn("tnum font-bold", Number(actualRate) > trip.fxRate ? "text-rose-600" : "text-emerald-700")}>
              {Number(actualRate) >= trip.fxRate ? "+" : ""}
              {formatIDR((Number(actualRate) || 0) - trip.fxRate)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setRateOpen(false);
              setCalcTitle(`Kalkulator Cepat · Kurs ${formatIDR(Number(actualRate) || trip.fxRate)}`);
              notify("Kurs aktual nota disimpan untuk sesi demo ini.", "Tidak mengubah snapshot order yang sudah dibuat.");
            }}
            className="mt-3 h-10 w-full rounded-xl bg-brand text-[11px] font-bold text-white"
          >
            Simpan Kurs Nota
          </button>
        </div>
      </Modal>
    </AdminShell>
  );
}

function ActualLineRow({
  orderCode,
  buyerName,
  item,
  onSave,
}: {
  orderCode: string;
  buyerName: string;
  item: OrderItem;
  onSave: (input: { purchasedQty: number; actualPriceForeign: number }) => void;
}) {
  const [qty, setQty] = useState(String(item.purchasedQty ?? item.qty));
  const [price, setPrice] = useState(String(item.actualPriceForeign ?? item.priceForeign));

  useEffect(() => {
    setQty(String(item.purchasedQty ?? item.qty));
    setPrice(String(item.actualPriceForeign ?? item.priceForeign));
  }, [item.purchasedQty, item.actualPriceForeign, item.qty, item.priceForeign]);

  const tone = FULFILLMENT_STYLE[item.fulfillmentStatus];

  return (
    <div className="rounded-xl border border-line bg-surface-low/60 p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[8.5px] font-bold text-ink">#{orderCode} · {buyerName}</p>
          <p className="text-[7.5px] text-ink-faint">
            {item.variantLabel} · pesan {item.qty} pcs · {formatIDR(item.unitPriceIdr * item.qty)}
          </p>
        </div>
        <span className={cn("rounded-full px-1.5 py-0.5 text-[7px] font-bold", tone.bg, tone.text)}>
          {FULFILLMENT_LABEL[item.fulfillmentStatus]}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-[0.8fr_1fr_auto] items-end gap-1.5">
        <label className="text-[7px] font-semibold text-ink-muted">
          Qty aktual
          <input
            value={qty}
            onChange={(event) => setQty(event.target.value)}
            inputMode="numeric"
            className="tnum mt-0.5 h-7 w-full rounded-md border border-line bg-card px-1.5 text-[9px] outline-none focus:border-brand"
          />
        </label>
        <label className="text-[7px] font-semibold text-ink-muted">
          Harga aktual ({item.currency})
          <input
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            inputMode="decimal"
            className="tnum mt-0.5 h-7 w-full rounded-md border border-line bg-card px-1.5 text-[9px] outline-none focus:border-brand"
          />
        </label>
        <button
          type="button"
          onClick={() =>
            onSave({
              purchasedQty: Number(qty.replace(/[^\d]/g, "")) || 0,
              actualPriceForeign: Number(price.replace(/[^\d.,]/g, "").replace(",", ".")) || 0,
            })
          }
          className="h-7 rounded-md bg-brand px-2 text-[8px] font-bold text-white hover:bg-brand-deep"
        >
          Simpan
        </button>
      </div>
    </div>
  );
}

function allocationPreview(row: Row, actualQty: number) {
  const candidates = [...row.orders].sort(
    (a, b) =>
      new Date(a.order.paidAt ?? a.order.createdAt).getTime() -
      new Date(b.order.paidAt ?? b.order.createdAt).getTime(),
  );
  let remaining = Math.max(0, Math.round(actualQty));
  return candidates.map(({ order, item }) => {
    const allocated = Math.min(item.qty, remaining);
    remaining -= allocated;
    return { order, item, allocated };
  });
}