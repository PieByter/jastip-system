"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Banknote,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  ExternalLink,
  Filter,
  PackageCheck,
  ReceiptText,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateTime, formatForeign, formatIDR, formatTime } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminButton, AdminField, AdminPageHeader, AdminStat, inputClass, selectInlineClass, selectClass } from "@/components/admin/admin-ui";
import { Modal, StatusBadge, cn } from "@/components/ui";
import { FULFILLMENT_LABEL, fulfillmentClasses } from "@/lib/status";
import type { HandoverMethod, Order, OrderStatus } from "@/lib/types";

const STATUS_FILTERS: Array<{ value: "all" | OrderStatus; label: string }> = [
  { value: "all", label: "Semua status" },
  { value: "PENDING_PAYMENT", label: "Menunggu bayar" },
  { value: "PAYMENT_SUBMITTED", label: "Menunggu verifikasi" },
  { value: "PAID", label: "Lunas" },
  { value: "PURCHASING", label: "Belanja" },
  { value: "IN_TRANSIT", label: "In transit" },
  { value: "ARRIVED", label: "Tiba di hub" },
  { value: "AWAITING_SHIPPING_PAYMENT", label: "Menunggu ongkir" },
  { value: "READY_TO_HANDOVER", label: "Siap serah" },
  { value: "SHIPPED", label: "Dikirim" },
  { value: "DELIVERED", label: "Diterima" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "CANCELLED", label: "Dibatalkan" },
  { value: "REFUND_PENDING", label: "Refund pending" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "EXPIRED", label: "Expired" },
];

const PAYMENT_STATUS_STYLE: Record<string, string> = {
  pending: "bg-surface-mid text-ink-faint",
  submitted: "bg-amber-100 text-amber-700",
  confirmed: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

export function AdminOrdersView() {
  const searchParams = useSearchParams();
  const {
    state,
    confirmPayment,
    rejectPayment,
    setOrderStatus,
    bulkSetOrderStatus,
    setShipping,
    markShipped,
    markDelivered,
    notify,
  } = useJastip();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [tripFilter, setTripFilter] = useState("all");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  const orders = useMemo(() => {
    return [...state.orders]
      .filter((order) => {
        if (statusFilter !== "all" && order.status !== statusFilter) return false;
        if (tripFilter !== "all" && order.tripId !== tripFilter) return false;
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        const trip = state.trips.find((entry) => entry.id === order.tripId);
        return [order.code, order.buyerName, order.buyerPhone, trip?.title, ...order.items.map((item) => item.nameSnapshot)]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.orders, state.trips, statusFilter, tripFilter, query]);

  const selected = selectedCode ? state.orders.find((order) => order.code === selectedCode) ?? null : null;

  const pendingPayment = state.orders.filter((order) => order.payments.some((payment) => payment.status === "submitted")).length;
  const fulfillment = state.orders.filter((order) => ["PAID", "PURCHASING", "IN_TRANSIT", "ARRIVED"].includes(order.status)).length;
  const shipping = state.orders.filter((order) =>
    ["ARRIVED", "AWAITING_SHIPPING_PAYMENT", "READY_TO_HANDOVER", "SHIPPED"].includes(order.status),
  ).length;
  const gmv = state.orders
    .filter((order) => !["CANCELLED", "EXPIRED", "REFUNDED", "PENDING_PAYMENT"].includes(order.status))
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Fulfillment"
        title="Order & Resi"
        description="Satu meja untuk semua order: verifikasi pembayaran, progres belanja, input ongkir, pengiriman, dan penyelesaian order."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[9px] font-semibold text-ink-soft">
            <ShieldCheck className="h-3 w-3 text-brand" /> Guard status aktif
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStat label="Total order" value={String(state.orders.length)} note={`${orders.length} sesuai filter`} icon={ReceiptText} />
        <AdminStat label="Menunggu pembayaran" value={String(pendingPayment)} note="bukti transfer perlu direview" tone={pendingPayment > 0 ? "amber" : "default"} icon={Banknote} />
        <AdminStat label="Dalam fulfillment" value={String(fulfillment)} note="PAID s.d. ARRIVED" icon={PackageCheck} />
        <AdminStat label="Butuh logistik" value={String(shipping)} note="ongkir / resi / serah terima" icon={Truck} />
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-surface-mid px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari kode / buyer / barang..."
                className="w-48 bg-transparent text-[10px] outline-none placeholder:text-ink-muted"
              />
            </div>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | OrderStatus)} className={`${selectInlineClass} w-auto`}>
              {STATUS_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
            <select value={tripFilter} onChange={(event) => setTripFilter(event.target.value)} className={`${selectInlineClass} w-auto`}>
              <option value="all">Semua trip</option>
              {state.trips.map((trip) => (
                <option key={trip.id} value={trip.id}>{trip.flag} {trip.title}</option>
              ))}
            </select>
            <span className="hidden items-center gap-1 text-[8.5px] text-ink-faint sm:flex">
              <Filter className="h-3 w-3" /> GMV terbayar {formatIDR(gmv)}
            </span>
          </div>
          <p className="text-[8.5px] text-ink-faint">Klik baris untuk membuka detail dan aksi status.</p>
        </div>

        {selectedCodes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-brand-soft/60 px-4 py-2.5">
            <span className="text-[9px] font-bold text-brand">{selectedCodes.length} order dipilih</span>
            <AdminButton
              size="sm"
              variant="secondary"
              onClick={() => {
                bulkSetOrderStatus(selectedCodes, "PURCHASING");
                setSelectedCodes([]);
              }}
            >
              <PackageCheck className="h-3 w-3" /> Mulai Belanja
            </AdminButton>
            <AdminButton
              size="sm"
              variant="secondary"
              onClick={() => {
                bulkSetOrderStatus(selectedCodes, "IN_TRANSIT");
                setSelectedCodes([]);
              }}
            >
              <Check className="h-3 w-3" /> Kirim IN_TRANSIT
            </AdminButton>
            <AdminButton
              size="sm"
              variant="secondary"
              onClick={() => {
                bulkSetOrderStatus(selectedCodes, "ARRIVED");
                setSelectedCodes([]);
              }}
            >
              <Truck className="h-3 w-3" /> Tandai Tiba
            </AdminButton>
            <button type="button" onClick={() => setSelectedCodes([])} className="ml-auto text-[8.5px] font-semibold text-ink-faint hover:text-ink">
              Bersihkan
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-left">
            <thead>
              <tr className="border-b border-line bg-surface-low/70 text-[8px] uppercase tracking-wider text-ink-muted">
                <th className="w-9 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={orders.length > 0 && orders.every((order) => selectedCodes.includes(order.code))}
                    onChange={() =>
                      setSelectedCodes(
                        orders.length > 0 && orders.every((order) => selectedCodes.includes(order.code))
                          ? []
                          : orders.map((order) => order.code),
                      )
                    }
                    className="h-3.5 w-3.5 accent-teal-700"
                    aria-label="Pilih semua order"
                  />
                </th>
                <th className="px-2 py-2.5 font-bold">Order</th>
                <th className="px-2 py-2.5 font-bold">Buyer & Trip</th>
                <th className="px-2 py-2.5 font-bold">Barang</th>
                <th className="w-[110px] px-2 py-2.5 font-bold">Nilai</th>
                <th className="w-[150px] px-2 py-2.5 font-bold">Pembayaran</th>
                <th className="w-[160px] px-2 py-2.5 font-bold">Status</th>
                <th className="w-[50px] px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <p className="text-[11px] font-bold text-ink">Tidak ada order yang cocok</p>
                    <p className="mt-1 text-[9px] text-ink-faint">Coba ubah filter status, trip, atau kata kunci.</p>
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const trip = state.trips.find((entry) => entry.id === order.tripId);
                  const itemsPayment = order.payments.find((payment) => payment.type === "items");
                  const shippingPayment = order.payments.find((payment) => payment.type === "shipping");
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedCode(order.code)}
                      className="cursor-pointer border-b border-line/70 transition hover:bg-surface-low/70"
                    >
                      <td className="px-3 py-2.5" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedCodes.includes(order.code)}
                          onChange={() =>
                            setSelectedCodes((current) =>
                              current.includes(order.code)
                                ? current.filter((code) => code !== order.code)
                                : [...current, order.code],
                            )
                          }
                          className="h-3.5 w-3.5 accent-teal-700"
                          aria-label={`Pilih order ${order.code}`}
                        />
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="text-[10px] font-black tracking-wide text-brand">#{order.code}</p>
                        <p className="mt-0.5 text-[8px] text-ink-faint">{formatDate(order.createdAt)}</p>
                        <p className="mt-0.5 text-[8px] text-ink-muted">{order.handoverMethod === "pickup" ? "Pickup hub" : order.shipment.courier ?? "Kurir belum dipilih"}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="text-[9.5px] font-bold text-ink">{order.buyerName}</p>
                        <p className="mt-0.5 text-[8px] text-ink-muted">{trip?.flag} {trip?.title}</p>
                        <p className="text-[8px] text-ink-faint">{order.address.city}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="line-clamp-1 max-w-[240px] text-[9px] text-ink-soft">
                          {order.items.map((item) => item.nameSnapshot).join(" · ")}
                        </p>
                        <p className="mt-0.5 text-[8px] text-ink-muted">
                          {order.items.length} SKU · {order.items.reduce((sum, item) => sum + item.qty, 0)} pcs
                        </p>
                        <div className="mt-1 flex gap-1">
                          {order.items.slice(0, 4).map((item) => (
                            <span key={item.id} className={cn("rounded px-1 py-0.5 text-[7px] font-semibold", fulfillmentClasses(item.fulfillmentStatus).badge)}>
                              {FULFILLMENT_LABEL[item.fulfillmentStatus]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="tnum text-[10px] font-extrabold text-ink">{formatIDR(order.total)}</p>
                        <p className="tnum mt-0.5 text-[8px] text-ink-muted">+ ongkir {order.shippingCost ? formatIDR(order.shippingCost) : "—"}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          <span className={cn("rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider", PAYMENT_STATUS_STYLE[itemsPayment?.status ?? "pending"])}>
                            Items · {itemsPayment?.status ?? "—"}
                          </span>
                          {shippingPayment && (
                            <span className={cn("rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider", PAYMENT_STATUS_STYLE[shippingPayment.status])}>
                              Ongkir · {shippingPayment.status}
                            </span>
                          )}
                        </div>
                        {order.receipt && (
                          <p className="tnum mt-1 text-[8px] text-ink-muted">{order.receipt.receiptNo}</p>
                        )}
                      </td>
                      <td className="px-2 py-2.5">
                        <StatusBadge status={order.status} />
                        <p className="mt-1 text-[8px] text-ink-faint">{formatDateTime(order.events.at(-1)?.at ?? order.createdAt)}</p>
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <ChevronRight className="ml-auto h-4 w-4 text-ink-muted" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <OrderDetailModal
        order={selected}
        onClose={() => setSelectedCode(null)}
        onConfirm={(type) => selected && confirmPayment(selected.code, type)}
        onReject={(type, reason) => selected && rejectPayment(selected.code, type, reason)}
        onStatus={(status) => {
          if (!selected) return;
          setOrderStatus(selected.code, status);
        }}
        onShipping={(input) => {
          if (!selected) return;
          setShipping(selected.code, input);
        }}
        onShipped={(courier, trackingNo) => {
          if (!selected) return;
          markShipped(selected.code, courier, trackingNo);
        }}
        onDelivered={() => selected && markDelivered(selected.code)}
        notify={notify}
      />
    </AdminShell>
  );
}

function OrderDetailModal({
  order,
  onClose,
  onConfirm,
  onReject,
  onStatus,
  onShipping,
  onShipped,
  onDelivered,
  notify,
}: {
  order: Order | null;
  onClose: () => void;
  onConfirm: (type: "items" | "shipping") => void;
  onReject: (type: "items" | "shipping", reason: string) => void;
  onStatus: (status: OrderStatus) => void;
  onShipping: (input: { cost: number; courier?: string; trackingNo?: string; note?: string; method?: HandoverMethod }) => void;
  onShipped: (courier: string, trackingNo: string) => void;
  onDelivered: () => void;
  notify: (message: string, description?: string) => void;
}) {
  const { state, revokeReceipt } = useJastip();
  const [rejectType, setRejectType] = useState<"items" | "shipping" | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [courier, setCourier] = useState("JNE Reguler");
  const [cost, setCost] = useState("18000");
  const [resi, setResi] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!order) return;
    setCourier(order.shipment.courier ?? "JNE Reguler");
    setCost(String(order.shippingCost ?? 18000));
    setResi(order.shipment.trackingNo ?? "");
    setNote(order.shipment.costNote ?? "");
    setRejectType(null);
    setRejectReason("");
  }, [order]);

  if (!order) return null;
  const trip = state.trips.find((entry) => entry.id === order.tripId);
  const shippingPayment = order.payments.find((payment) => payment.type === "shipping");
  const allResolved = order.items.every((item) => item.fulfillmentStatus !== "pending");
  const totalWeight = order.items.reduce((sum, item) => sum + item.weightKg * item.qty, 0);
  const paid = order.payments.filter((payment) => payment.status === "confirmed").reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <Modal open={Boolean(order)} onClose={onClose} className="sm:max-w-3xl" labelledBy="order-detail-title">
      <div className="p-6 pt-10 sm:p-7 sm:pt-8">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">Order Detail</p>
            <h2 id="order-detail-title" className="tnum mt-0.5 text-lg font-extrabold text-ink">#{order.code}</h2>
            <p className="mt-0.5 text-[9.5px] text-ink-faint">
              {order.buyerName} · {trip?.flag} {trip?.title} · {formatDate(order.createdAt)}
            </p>
          </div>
          <StatusBadge status={order.status} size="md" />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Total tagihan", value: formatIDR(order.total) },
            { label: "Sudah dibayar", value: formatIDR(paid) },
            { label: "Ongkir", value: order.shippingCost ? formatIDR(order.shippingCost) : "Belum diinput" },
            { label: "Berat", value: `${totalWeight.toFixed(2)} kg` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-surface-low px-2.5 py-2">
              <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">{stat.label}</p>
              <p className="tnum mt-0.5 text-[11px] font-extrabold text-ink">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-line p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Barang ({order.items.length} SKU)</p>
            <div className="mt-2 space-y-1.5">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md bg-surface-mid">
                    <Image src={item.image} alt="" fill sizes="32px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[9px] font-semibold text-ink">{item.nameSnapshot}</p>
                    <p className="text-[7.5px] text-ink-faint">{item.qty} pcs · {item.variantLabel} · {formatForeign(item.priceForeign, item.currency)}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[7px] font-bold", fulfillmentClasses(item.fulfillmentStatus).badge)}>
                    {FULFILLMENT_LABEL[item.fulfillmentStatus]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Pembayaran</p>
            <div className="mt-2 space-y-1.5">
              {order.payments.map((payment) => (
                <div key={payment.id} className="rounded-lg bg-surface-low px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[8.5px] font-bold text-ink">
                      {payment.type === "items" ? "Titipan" : "Ongkir"} · {formatIDR(payment.amount)}
                    </p>
                    <span className={cn("rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase", PAYMENT_STATUS_STYLE[payment.status])}>
                      {payment.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[7.5px] text-ink-faint">
                    {payment.bank ?? "BCA"} · {payment.sender ?? order.buyerName}
                    {payment.submittedAt ? ` · ${formatTime(payment.submittedAt)}` : ""}
                  </p>
                  {payment.proofUrl && (
                    <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[7.5px] font-bold text-brand">
                      <ExternalLink className="h-2.5 w-2.5" /> Lihat bukti
                    </a>
                  )}
                  {payment.status === "submitted" && (
                    <div className="mt-1.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onConfirm(payment.type)}
                        className="inline-flex h-6 items-center gap-1 rounded bg-brand px-2 text-[7.5px] font-bold text-white"
                      >
                        <CheckCheck className="h-2.5 w-2.5" /> Konfirmasi
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectType(rejectType === payment.type ? null : payment.type)}
                        className="inline-flex h-6 items-center gap-1 rounded border border-line bg-card px-2 text-[7.5px] font-bold text-rose-600"
                      >
                        <XCircle className="h-2.5 w-2.5" /> Tolak
                      </button>
                    </div>
                  )}
                  {rejectType === payment.type && (
                    <div className="mt-1.5 flex gap-1.5">
                      <input value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Alasan penolakan..." className="h-6 flex-1 rounded border border-line px-1.5 text-[7.5px] outline-none" />
                      <button
                        type="button"
                        onClick={() => {
                          if (!rejectReason.trim()) {
                            notify("Alasan penolakan wajib diisi.");
                            return;
                          }
                          onReject(payment.type, rejectReason.trim());
                          setRejectType(null);
                          setRejectReason("");
                        }}
                        className="h-6 rounded bg-rose-600 px-2 text-[7.5px] font-bold text-white"
                      >
                        Kirim
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {order.receipt && (
              <div className="mt-2 flex items-center justify-between rounded-lg border border-dashed border-line px-2.5 py-1.5">
                <div>
                  <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Kuitansi</p>
                  <p className="tnum text-[8.5px] font-semibold text-ink">{order.receipt.receiptNo}</p>
                  {order.receipt.revokedAt && (
                    <p className="text-[7.5px] text-rose-500">Tautan verifikasi dicabut</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-brand px-1.5 py-0.5 text-[7px] font-black uppercase text-white">Lunas</span>
                  {!order.receipt.revokedAt && (
                    <button
                      type="button"
                      onClick={() => revokeReceipt(order.code)}
                      className="rounded border border-line bg-card px-1.5 py-0.5 text-[7px] font-bold text-rose-600 hover:border-rose-200"
                    >
                      Cabut tautan
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {order.requests.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700">Request Buyer</p>
            {order.requests.map((request) => (
              <div key={request.id} className="mt-1.5 flex items-start justify-between gap-2 text-[8.5px]">
                <div>
                  <p className="font-bold text-ink">{request.type === "claim" ? "Klaim" : "Pembatalan"} · {request.reason}</p>
                  <p className="text-ink-faint">{request.description}</p>
                </div>
                <span className="rounded-full bg-card px-1.5 py-0.5 text-[7px] font-bold uppercase text-amber-700">{request.status}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Aksi Fulfillment</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {order.status === "PAID" && (
              <AdminButton size="sm" onClick={() => onStatus("PURCHASING")}>
                <PackageCheck className="h-3 w-3" /> Mulai Belanja
              </AdminButton>
            )}
            {order.status === "PURCHASING" && (
              <AdminButton size="sm" disabled={!allResolved} onClick={() => onStatus("IN_TRANSIT")}>
                <Check className="h-3 w-3" /> Kirim ke IN_TRANSIT
              </AdminButton>
            )}
            {order.status === "IN_TRANSIT" && (
              <AdminButton size="sm" onClick={() => onStatus("ARRIVED")}>
                <Truck className="h-3 w-3" /> Tandai Tiba di Hub
              </AdminButton>
            )}
            {order.status === "DELIVERED" && (
              <AdminButton size="sm" onClick={() => onStatus("COMPLETED")}>
                <Check className="h-3 w-3" /> Selesaikan Order
              </AdminButton>
            )}
            {order.status === "PENDING_PAYMENT" && (
              <AdminButton size="sm" variant="secondary" onClick={() => onStatus("CANCELLED")}>
                Batalkan Order
              </AdminButton>
            )}
            {["PAID", "PURCHASING"].includes(order.status) && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-surface-low px-2 py-1 text-[8px] text-ink-faint">
                <Clock3 className="h-3 w-3" /> Order dibuat {formatDate(order.createdAt)}
              </span>
            )}
            {order.status === "PURCHASING" && !allResolved && (
              <span className="text-[8px] font-medium text-amber-700">Selesaikan checklist belanja sebelum IN_TRANSIT.</span>
            )}
          </div>

          {["ARRIVED", "AWAITING_SHIPPING_PAYMENT"].includes(order.status) && (
            <div className="mt-3 rounded-lg bg-surface-low p-2.5">
              <div className="grid gap-2 sm:grid-cols-3">
                <AdminField label="Ekspedisi">
                  <select value={courier} onChange={(event) => setCourier(event.target.value)} className={selectClass}>
                    {["JNE Reguler", "JNE YES", "SiCepat", "J&T Express", "Gojek Instant", "Grab Same-Day", "Ambil di Hub"].map((entry) => (
                      <option key={entry}>{entry}</option>
                    ))}
                  </select>
                </AdminField>
                <AdminField label="Ongkir (Rp)">
                  <input value={cost} onChange={(event) => setCost(event.target.value)} className={inputClass} inputMode="numeric" />
                </AdminField>
                <AdminField label="Resi / AWB">
                  <input value={resi} onChange={(event) => setResi(event.target.value)} className={inputClass} placeholder="Opsional" />
                </AdminField>
              </div>
              <div className="mt-2 flex gap-1.5">
                <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan biaya..." className={`${inputClass} flex-1`} />
                <AdminButton
                  size="sm"
                  onClick={() => {
                    const nominal = Number(cost.replace(/[^\d]/g, ""));
                    if (!nominal) {
                      notify("Nominal ongkir wajib diisi.");
                      return;
                    }
                    onShipping({ cost: nominal, courier, trackingNo: resi || undefined, note });
                  }}
                >
                  Simpan & Tagih Ongkir
                </AdminButton>
              </div>
              {shippingPayment?.status === "submitted" && (
                <p className="mt-1.5 text-[8px] font-semibold text-amber-700">Bukti ongkir menunggu verifikasi. Konfirmasi dari panel pembayaran di atas.</p>
              )}
            </div>
          )}

          {["READY_TO_HANDOVER", "SHIPPED"].includes(order.status) && (
            <div className="mt-3 flex flex-col gap-2 rounded-lg bg-surface-low p-2.5 sm:flex-row sm:items-end">
              <AdminField label="Kurir" className="flex-1">
                <input value={courier} onChange={(event) => setCourier(event.target.value)} className={inputClass} />
              </AdminField>
              <AdminField label="Nomor resi" className="flex-1">
                <input value={resi} onChange={(event) => setResi(event.target.value)} className={inputClass} />
              </AdminField>
              {order.status === "READY_TO_HANDOVER" ? (
                <AdminButton
                  size="sm"
                  onClick={() => {
                    if (!resi.trim()) {
                      notify("Nomor resi wajib diisi.");
                      return;
                    }
                    onShipped(courier, resi.trim());
                  }}
                >
                  Tandai Dikirim
                </AdminButton>
              ) : (
                <AdminButton size="sm" onClick={onDelivered}>
                  Tandai Diterima
                </AdminButton>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Timeline</p>
          <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
            {[...order.events].reverse().map((event) => (
              <div key={event.id} className="flex gap-2 text-[8px]">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                <div>
                  <p className="font-semibold text-ink">{event.title}</p>
                  <p className="text-ink-faint">{formatDateTime(event.at)}{event.actor ? ` · ${event.actor}` : ""}</p>
                  {event.description && <p className="text-ink-muted">{event.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <AdminButton variant="secondary" onClick={onClose}>Tutup</AdminButton>
        </div>
      </div>
    </Modal>
  );
}
