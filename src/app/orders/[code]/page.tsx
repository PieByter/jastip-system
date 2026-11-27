"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  FileCheck2,
  FileText,
  HelpCircle,
  Landmark,
  LockKeyhole,
  MapPin,
  MessageCircle,
  PackageCheck,
  Printer,
  ReceiptText,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateRange, formatDateTime, formatForeign, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PaymentDialog } from "@/components/payment-dialog";
import { StatusBadge, Modal, cn } from "@/components/ui";
import { FULFILLMENT_LABEL, fulfillmentClasses, TIMELINE_STEPS } from "@/lib/status";
import type { Order, OrderEvent, RequestEvidence } from "@/lib/types";

function statusActiveIndex(status: Order["status"]): number {
  switch (status) {
    case "PENDING_PAYMENT":
    case "PAYMENT_SUBMITTED":
      return 1;
    case "PAID":
    case "PURCHASING":
      return 2;
    case "IN_TRANSIT":
      return 3;
    case "ARRIVED":
      return 4;
    case "AWAITING_SHIPPING_PAYMENT":
    case "READY_TO_HANDOVER":
      return 5;
    case "SHIPPED":
      return 6;
    case "DELIVERED":
    case "COMPLETED":
      return 7;
    default:
      return 0;
  }
}

function stepEvent(order: Order, index: number): OrderEvent | undefined {
  const byType = (...types: OrderEvent["type"][]) =>
    [...order.events].reverse().find((event) => types.includes(event.type));
  switch (index) {
    case 0:
      return byType("created");
    case 1:
      return byType("paid", "proof_submitted");
    case 2:
      return byType("purchasing");
    case 3:
      return byType("in_transit");
    case 4:
      return byType("arrived");
    case 5:
      return byType("shipped", "ready_to_handover", "shipping_submitted", "shipping_cost");
    case 6:
      return byType("delivered", "completed");
    default:
      return undefined;
  }
}

function futureCopy(order: Order, index: number, tripEta: string): string {
  switch (index) {
    case 1:
      return "Unggah bukti transfer agar admin bisa memverifikasi pembayaran.";
    case 2:
      return "Shopper akan berbelanja di official store setelah pembayaran lunas.";
    case 3:
      return `Paket menyusul keberangkatan trip. Estimasi tiba ${tripEta}.`;
    case 4:
      return "Serah terima kargo internasional dan penimbangan ulang di sortir hub.";
    case 5:
      return "Admin akan menginput ongkir domestik setelah barang tiba.";
    case 6:
      return "Jendela klaim 2x24 jam dibuka setelah admin menandai barang diterima.";
    default:
      return "";
  }
}

export default function OrderTrackingPage() {
  const params = useParams<{ code: string }>();
  const { state, user, hydrated, openAuth, notify, requestCancellation, submitClaim } = useJastip();
  const order = state.orders.find((entry) => entry.code === params.code);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<"items" | "shipping">("items");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimReason, setClaimReason] = useState("Barang rusak");
  const [claimDescription, setClaimDescription] = useState("");
  const [claimItemId, setClaimItemId] = useState("");
  const [claimEvidence, setClaimEvidence] = useState<RequestEvidence[]>([]);

  const trip = order ? state.trips.find((entry) => entry.id === order.tripId) : undefined;
  const isOwner = Boolean(user && order && (order.userId === user.id || user.role === "admin"));
  const receipt = order?.receipt;
  const itemsPayment = order?.payments.find((payment) => payment.type === "items");
  const shippingPayment = order?.payments.find((payment) => payment.type === "shipping");
  const weight = useMemo(
    () =>
      order?.items.reduce(
        (sum, item) => sum + item.weightKg * (item.purchasedQty ?? item.qty),
        0,
      ) ?? 0,
    [order],
  );
  const allPaid = itemsPayment?.status === "confirmed" && (!order?.shippingCost || shippingPayment?.status === "confirmed");
  const itemsPaymentSubmitted = itemsPayment?.status === "submitted";
  const shippingSubmitted = shippingPayment?.status === "submitted";
  const needsShippingPayment =
    order?.status === "ARRIVED" || (order?.status === "AWAITING_SHIPPING_PAYMENT" && !shippingSubmitted);
  const activeClaims = order?.requests.filter((request) => request.type === "claim" && (request.status === "open" || request.status === "approved")) ?? [];
  const claimableItems =
    order?.items.filter(
      (item) => !activeClaims.some((request) => request.orderItemId === item.id),
    ) ?? [];
  const claimEligible = order?.status === "DELIVERED" && claimableItems.length > 0;
  const hasOpenCancel = Boolean(order?.requests.some((request) => request.type === "cancel" && request.status === "open"));
  const canCancel =
    order &&
    ["PENDING_PAYMENT", "PAID", "PURCHASING"].includes(order.status) &&
    !hasOpenCancel;

  if (!hydrated) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4">
          <div className="h-40 w-full animate-pulse rounded-2xl bg-surface-high/70" />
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
          <h1 className="mt-4 text-xl font-extrabold text-ink">Masuk untuk melihat order</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-faint">
            Tracking dan kuitansi hanya bisa dibuka oleh pemilik order. Kode order tidak menjadi satu-satunya kontrol
            akses (IDOR protection).
          </p>
          <button type="button" onClick={openAuth} className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
            Masuk / Daftar
          </button>
        </main>
        <SiteFooter />
      </>
    );
  }

  if (!order || !trip || !isOwner) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[62vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <LockKeyhole className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Order tidak dapat diakses</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-faint">
            Order ini bukan milik akun yang sedang masuk, atau kode order tidak valid. Jika kamu admin, buka lewat Ops
            Console.
          </p>
          <div className="mt-5 flex gap-2">
            <Link href="/orders" className="rounded-xl border border-line bg-card px-4 py-2.5 text-xs font-bold text-ink">
              Pesanan Saya
            </Link>
            <Link href="/" className="rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white">
              Etalase
            </Link>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const activeIndex = statusActiveIndex(order.status);
  const lastEvent = order.events.at(-1);
  const extraEvents = order.events
    .filter((event) => event.type === "eta" || event.type === "allocation")
    .slice()
    .reverse();
  const tripEta = formatDateRange(trip.etaMin, trip.etaMax);
  const totalWeight = order.items.reduce((sum, item) => sum + item.weightKg * item.qty, 0);
  const paidAmount = order.payments
    .filter((payment) => payment.status === "confirmed")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const openPayment = (type: "items" | "shipping") => {
    setPaymentType(type);
    setPaymentOpen(true);
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <Link href="/orders" className="hover:text-brand">Tracking Pesanan</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-ink-soft">{order.code}</span>
        </nav>

        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-[10px] font-black tracking-wider text-brand">
                #{order.code}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-1 text-[9.5px] font-semibold text-ink-soft">
                {trip.flag} {trip.title} · {trip.batch}
              </span>
              <span className="inline-flex items-center gap-1 text-[9.5px] text-ink-faint">
                <UserRound className="h-3 w-3" /> {order.buyerName}
              </span>
            </div>
            <h1 className="mt-2 text-[25px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
              Pelacakan Titipan &amp; Kuitansi Digital
            </h1>
            <p className="mt-1 text-[11.5px] text-ink-faint">
              Sistem verifikasi kustodian barang luar negeri dengan garansi keaslian 100% dan penampungan escrow
              terdaftar.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <StatusBadge status={order.status} size="md" />
            <span className="text-[9.5px] text-ink-faint">
              Update {lastEvent ? formatDateTime(lastEvent.at) : formatDateTime(order.createdAt)}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {receipt && (
                <Link
                  href={`/orders/${order.code}/receipt`}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[9.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
                >
                  <ReceiptText className="h-3 w-3" /> Buka Kuitansi
                </Link>
              )}
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[9.5px] font-bold text-ink-soft hover:border-rose-300 hover:text-rose-600"
                >
                  <RotateCcw className="h-3 w-3" /> Ajukan Pembatalan
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <MetricCard
            icon={CalendarDays}
            label="Estimasi Tiba (TR-2)"
            value={tripEta}
            note={`Pendaratan & sortir hub · ETA ${formatDate(trip.etaMin)}`}
            tone="brand"
          />
          <MetricCard
            icon={Scale}
            label="Verifikasi Timbangan"
            value={`${totalWeight.toFixed(2).replace(".", ",")} kg`}
            note={weight > 0 ? "QC & packing bubble wrap" : "Menunggu penimbangan hub"}
            tone="brand"
          />
          <MetricCard
            icon={Banknote}
            label="Status Pembayaran"
            value={
              order.status === "REFUNDED"
                ? "Direfund"
                : order.status === "REFUND_PENDING"
                  ? "Refund diproses"
                  : order.status === "CANCELLED"
                    ? "Dibatalkan"
                    : order.status === "EXPIRED"
                      ? "Kedaluwarsa"
                      : allPaid
                        ? "Semua Lunas"
                        : itemsPayment?.status === "confirmed"
                          ? "Barang Lunas 100%"
                          : itemsPayment?.status === "submitted"
                            ? "Menunggu Verifikasi"
                            : "Menunggu Pembayaran"
            }
            note={
              order.refund
                ? `Refund ${formatIDR(order.refund.amount)} · ${order.refund.status === "executed" ? "sudah ditransfer" : "menunggu transfer"}`
                : itemsPayment?.status === "submitted"
                  ? "Bukti transfer sedang diperiksa admin"
                  : order.shippingCost
                    ? shippingPayment?.status === "confirmed"
                      ? "Barang + ongkir terkonfirmasi"
                      : `Ongkir domestik ${formatIDR(order.shippingCost)} · ${shippingSubmitted ? "menunggu verifikasi" : "belum dibayar"}`
                    : "Ongkir dihitung setelah tiba"
            }
            tone={allPaid ? "brand" : "amber"}
          />
          <MetricCard
            icon={Truck}
            label="Kurir Terpilih"
            value={order.shipment.courier ?? (order.handoverMethod === "pickup" ? "Self-Pickup Hub" : "Belum dipilih")}
            note={`Tujuan: ${order.address.city}`}
            tone="brand"
          />
        </div>

        {order.status === "PENDING_PAYMENT" && (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <AlertTriangle className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Langkah Selanjutnya</p>
                <p className="mt-0.5 text-[12px] font-extrabold text-ink">Selesaikan pembayaran sebelum reservasi kuota berakhir</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-amber-900/75">
                  Transfer <strong className="tnum">{formatIDR(order.total)}</strong> (termasuk kode unik {order.uniqueCode})
                  ke rekening escrow, lalu unggah bukti. Batas waktu {formatDateTime(order.expiresAt)}.
                </p>
                {itemsPayment?.status === "rejected" && (
                  <p className="mt-1 text-[9.5px] font-semibold text-rose-600">Bukti sebelumnya ditolak: {itemsPayment.rejectReason}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPayment("items")}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-amber-700"
            >
              <CreditCard className="h-4 w-4" /> Bayar &amp; Unggah Bukti
            </button>
          </div>
        )}

        {itemsPaymentSubmitted && (
          <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                <Clock3 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold text-sky-900">Bukti pembayaran sedang diverifikasi admin</p>
                <p className="mt-0.5 text-[9.5px] text-sky-800/75">
                  Diunggah {itemsPayment?.submittedAt ? formatDateTime(itemsPayment.submittedAt) : "-"} · sistem mencocokkan
                  kode unik {order.uniqueCode}. Tidak perlu transfer ulang.
                </p>
              </div>
            </div>
            {itemsPayment?.proofUrl && (
              <a href={itemsPayment.proofUrl} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border border-sky-200 bg-card px-3 py-1.5 text-[9.5px] font-bold text-sky-700">
                Lihat bukti
              </a>
            )}
          </div>
        )}

        {(needsShippingPayment || (order.status === "AWAITING_SHIPPING_PAYMENT" && shippingSubmitted)) && (
          <div
            className={cn(
              "mt-3 flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between",
              shippingSubmitted ? "border-sky-200 bg-sky-50" : "border-amber-200 bg-gradient-to-r from-amber-50 to-white",
            )}
          >
            <div className="flex items-start gap-2.5">
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", shippingSubmitted ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-700")}>
                {shippingSubmitted ? <Clock3 className="h-4.5 w-4.5" /> : <AlertTriangle className="h-4.5 w-4.5" />}
              </span>
              <div>
                <p className={cn("text-[10px] font-bold uppercase tracking-wider", shippingSubmitted ? "text-sky-700" : "text-amber-700")}>
                  Langkah Selanjutnya
                </p>
                <p className="mt-0.5 text-[12px] font-extrabold text-ink">
                  {shippingSubmitted ? "Bukti ongkir sedang menunggu verifikasi" : "Pelunasan Ongkir Domestik Diperlukan"}
                </p>
                <p className="mt-0.5 max-w-2xl text-[10px] leading-relaxed text-ink-faint">
                  {shippingSubmitted
                    ? "Admin akan mengonfirmasi pembayaran ongkir, lalu paket masuk status READY_TO_HANDOVER."
                    : `Barang pesananmu sudah ditimbang di Sortir Hub Jakarta (${totalWeight.toFixed(1)} kg). Selesaikan tagihan ongkir ${formatIDR(order.shippingCost ?? 0)} agar paket diserahkan ke ${order.shipment.courier ?? "kurir"}.`}
                </p>
              </div>
            </div>
            {!shippingSubmitted && (
              <button
                type="button"
                onClick={() => openPayment("shipping")}
                className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-amber-700"
              >
                <Truck className="h-4 w-4" /> Bayar Ongkir {formatIDR(order.shippingCost ?? 0)}
              </button>
            )}
          </div>
        )}

        {order.status === "READY_TO_HANDOVER" && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3">
            <PackageCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand" />
            <div>
              <p className="text-[11px] font-bold text-brand">Ongkir lunas — paket siap diserahkan</p>
              <p className="mt-0.5 text-[9.5px] text-teal-800/75">
                Admin akan menyiapkan paket dan memasukkan nomor resi. Pantau halaman ini untuk update berikutnya.
              </p>
            </div>
          </div>
        )}

        {order.status === "SHIPPED" && (
          <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold text-sky-900">Paket sedang dalam pengiriman</p>
              <p className="mt-0.5 text-[9.5px] text-sky-800/75">
                {order.shipment.courier} · Resi <strong className="tnum">{order.shipment.trackingNo}</strong>
                {order.shipment.shippedAt ? ` · dikirim ${formatDateTime(order.shipment.shippedAt)}` : ""}
              </p>
            </div>
            {order.shipment.trackingNo && (
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(`${order.shipment.courier} ${order.shipment.trackingNo}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-sky-200 bg-card px-3 py-1.5 text-[9.5px] font-bold text-sky-700"
              >
                Lacak resi
              </a>
            )}
          </div>
        )}

        {order.status === "DELIVERED" && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-[11px] font-bold text-emerald-800">Barang diterima — jendela klaim 2x24 jam dibuka</p>
              <p className="mt-0.5 text-[9.5px] text-emerald-800/75">
                Ajukan klaim melalui Pusat Klaim jika ada kerusakan, salah kirim, atau kekurangan. Klaim otomatis tertutup
                saat jendela berakhir.
              </p>
            </div>
          </div>
        )}

        {order.status === "COMPLETED" && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-[11px] font-bold text-emerald-800">Order selesai</p>
              <p className="mt-0.5 text-[9.5px] text-emerald-800/75">
                Jendela klaim telah berakhir atau klaim sudah diselesaikan. Kuitansi tetap dapat diunduh dari halaman ini.
              </p>
            </div>
          </div>
        )}

        {order.status === "EXPIRED" && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
            <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600" />
            <div>
              <p className="text-[11px] font-bold text-rose-800">Order kedaluwarsa</p>
              <p className="mt-0.5 text-[9.5px] text-rose-800/75">
                Batas waktu pembayaran terlewati. Kuota bagasi sudah dilepas otomatis. Silakan buat order baru atau
                hubungi CS jika sudah terlanjur transfer.
              </p>
            </div>
          </div>
        )}

        {order.status === "CANCELLED" && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
            <RotateCcw className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600" />
            <div>
              <p className="text-[11px] font-bold text-rose-800">Order dibatalkan</p>
              <p className="mt-0.5 text-[9.5px] text-rose-800/75">
                {order.requests.find((request) => request.type === "cancel")?.decision ??
                  "Order telah dibatalkan. Kuota baris yang belum dibeli dikembalikan ke etalase."}
              </p>
            </div>
          </div>
        )}

        {["REFUND_PENDING", "REFUNDED"].includes(order.status) && order.refund && (
          <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-violet-700 ring-1 ring-violet-200">
                <Banknote className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                  {order.status === "REFUNDED" ? "Refund selesai" : "Refund diproses"}
                </p>
                <p className="mt-0.5 text-[12px] font-extrabold text-ink">
                  {formatIDR(order.refund.amount)} ke rekening buyer
                </p>
                <p className="mt-0.5 text-[9.5px] text-violet-900/70">
                  {order.refund.deduction ? `Potongan komisi ${formatIDR(order.refund.deduction)} · ` : ""}
                  {order.refund.status === "executed"
                    ? `Ditransfer ${order.refund.executedAt ? formatDateTime(order.refund.executedAt) : ""}`
                    : "Menunggu eksekusi transfer manual oleh admin."}
                </p>
              </div>
            </div>
            {order.refund.proofName && (
              <span className="rounded-lg border border-violet-200 bg-card px-2.5 py-1.5 text-[8.5px] font-semibold text-violet-700">
                Bukti: {order.refund.proofName}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <section className="rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink">
                    <Clock3 className="h-4 w-4 text-brand" /> Timeline Status Pemesanan
                  </h2>
                  <p className="mt-0.5 text-[9.5px] text-ink-faint">
                    Lacak riwayat perjalanan titipan luar negeri secara deterministik.
                  </p>
                </div>
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[8.5px] font-bold text-brand">
                  Step {Math.min(activeIndex + 1, 7)} dari 7
                </span>
              </div>
              <div className="px-4 py-4">
                <ol className="relative space-y-0">
                  {TIMELINE_STEPS.map((step, index) => {
                    const done = index < activeIndex || (order.status === "COMPLETED" && index <= 6);
                    const active = index === activeIndex && order.status !== "COMPLETED";
                    const event = stepEvent(order, index);
                    const isAlert = active && (index === 1 || index === 5) && !["PAYMENT_SUBMITTED"].includes(order.status);
                    return (
                      <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
                        {index < TIMELINE_STEPS.length - 1 && (
                          <span
                            className={cn(
                              "absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-0.5 rounded-full",
                              done ? "bg-brand" : "bg-line",
                            )}
                          />
                        )}
                        <span
                          className={cn(
                            "relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                            done
                              ? "border-brand bg-brand text-white"
                              : active
                                ? isAlert
                                  ? "border-amber-500 bg-amber-50 text-amber-700"
                                  : "border-brand bg-card text-brand"
                                : "border-line bg-surface-low text-ink-muted",
                          )}
                        >
                          {done ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          ) : active ? (
                            <span className={cn("h-2 w-2 rounded-full", isAlert ? "bg-amber-500" : "animate-pulse-soft bg-brand")} />
                          ) : (
                            index + 1
                          )}
                        </span>
                        <div className={cn("min-w-0 flex-1", !done && !active && "opacity-60")}>
                          <div className="flex flex-wrap items-start justify-between gap-1">
                            <p className={cn("text-[11px] font-bold", active ? "text-brand" : "text-ink")}>{step.label}</p>
                            <span className="shrink-0 text-[8.5px] text-ink-muted">
                              {event ? formatDateTime(event.at) : active ? "Menunggu tindakan" : "—"}
                            </span>
                          </div>
                          {event && (
                            <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-faint">{event.description}</p>
                          )}
                          {!event && active && (
                            <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-faint">
                              {futureCopy(order, index, tripEta)}
                            </p>
                          )}
                          {index === 1 && active && order.status === "PAYMENT_SUBMITTED" && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">
                              <Clock3 className="h-2.5 w-2.5" /> Menunggu verifikasi admin
                            </span>
                          )}
                          {index === 4 && active && (
                            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[8px] font-bold text-amber-700">
                              <AlertTriangle className="h-2.5 w-2.5" /> Menunggu pelunasan ongkir
                            </div>
                          )}
                          {event?.actor && index > 0 && (
                            <p className="mt-0.5 text-[8px] text-ink-muted">oleh {event.actor}</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {extraEvents.length > 0 && (
                  <div className="mt-3 space-y-1.5 rounded-xl border border-dashed border-line bg-surface-low/50 px-3 py-2.5">
                    <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">Catatan perubahan ETA & fulfillment</p>
                    {extraEvents.map((event) => (
                      <div key={event.id} className="text-[8.5px] leading-relaxed">
                        <p className="font-semibold text-ink-soft">
                          {event.title} · <span className="font-normal text-ink-muted">{formatDateTime(event.at)}</span>
                        </p>
                        {event.description && <p className="text-ink-faint">{event.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink">
                    <ShoppingBag className="h-4 w-4 text-brand" /> Daftar Barang dalam Koper (Verified)
                  </h2>
                  <p className="mt-0.5 text-[9.5px] text-ink-faint">
                    {order.items.length} SKU · {order.items.reduce((sum, item) => sum + item.qty, 0)} pcs · status per baris terlihat
                  </p>
                </div>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-brand">
                  Struk Terlampir
                </span>
              </div>
              <div className="divide-y divide-line">
                {order.items.map((item) => {
                  const tone = fulfillmentClasses(item.fulfillmentStatus);
                  return (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-low ring-1 ring-line">
                        <Image src={item.image} alt={item.nameSnapshot} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[11px] font-bold text-ink">{item.nameSnapshot}</p>
                        <p className="mt-0.5 text-[9px] text-ink-faint">
                          {item.qty} pcs · {item.variantLabel} · {item.store}
                          {item.purchasedQty !== undefined && item.purchasedQty !== item.qty
                            ? ` · aktual ${item.purchasedQty}/${item.qty} pcs`
                            : ""}
                        </p>
                        <span className={cn("mt-1 inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8px] font-bold", tone.badge)}>
                          <span className={cn("h-1 w-1 rounded-full", tone.dot)} /> {FULFILLMENT_LABEL[item.fulfillmentStatus]}
                          {item.fulfillmentStatus === "purchased" && item.purchasedQty ? ` · ${item.purchasedQty} pcs` : ""}
                        </span>
                        {item.fulfillmentStatus === "unavailable" && (
                          <p className="mt-1 text-[8.5px] font-medium text-rose-600">
                            Barang kosong · nilai baris akan direfund penuh oleh admin.
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="tnum text-[11px] font-extrabold text-ink">{formatIDR(item.unitPriceIdr * item.qty)}</p>
                        <p className="tnum mt-0.5 text-[8.5px] text-ink-muted">
                          @{formatIDR(item.unitPriceIdr)} · {formatForeign(item.priceForeign, item.currency)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-low/60 px-4 py-2.5 text-[9.5px] text-ink-faint">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-brand" /> {order.address.recipient} · {order.address.city}
                </span>
                <span>{order.items.length} baris · total {formatIDR(order.total)}</span>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink">
                    <ShieldCheck className="h-4 w-4 text-brand" /> Pusat Klaim &amp; Garansi Barang
                  </h2>
                  <p className="mt-0.5 text-[9.5px] text-ink-faint">Proteksi jasa titip 2x24 jam setelah DELIVERED.</p>
                </div>
                <span className={cn("rounded-full border px-2 py-1 text-[8px] font-bold uppercase tracking-wider", claimEligible ? "border-emerald-200 bg-emerald-50 text-emerald-700" : activeClaims.length > 0 ? "border-amber-200 bg-amber-50 text-amber-700" : "border-line bg-surface-low text-ink-muted")}>
                  {claimEligible
                    ? "Klaim terbuka"
                    : order.status === "COMPLETED" && activeClaims.length > 0
                      ? "Selesai"
                      : activeClaims.length > 0
                        ? "Sedang diproses"
                        : "Belum aktif"}
                </span>
              </div>
              <div className="px-4 py-3">
                <div className="rounded-xl bg-surface-low px-3 py-2.5 text-[9.5px] leading-relaxed text-ink-faint">
                  <p className="font-bold text-ink-soft">Ketentuan Garansi</p>
                  <p className="mt-1">
                    Pengajuan klaim kerusakan fisik, barang tertukar, atau kekurangan jumlah harus disertai video
                    unboxing tanpa cut dan foto detail. Klaim diputuskan admin maksimal 2x24 jam.
                  </p>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[9.5px] text-ink-faint">
                    {claimEligible
                      ? "Jendela klaim aktif sejak admin menandai DELIVERED."
                      : order.status === "COMPLETED"
                        ? "Order sudah selesai; jendela klaim ditutup."
                        : activeClaims.length > 0
                          ? "Klaimmu sedang ditinjau admin. Pantau keputusan di bawah."
                          : "Tombol klaim aktif setelah barang berstatus DELIVERED."}
                  </p>
                  <button
                    type="button"
                    disabled={!claimEligible}
                    onClick={() => {
                      setClaimItemId(claimableItems[0]?.id ?? order.items[0]?.id ?? "");
                      setClaimEvidence([]);
                      setClaimDescription("");
                      setClaimOpen(true);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[9.5px] font-bold transition",
                      claimEligible
                        ? "border-brand bg-brand text-white hover:bg-brand-deep"
                        : "cursor-not-allowed border-line bg-surface-low text-ink-muted",
                    )}
                  >
                    <FileCheck2 className="h-3 w-3" />{" "}
                    {claimEligible ? "Buka Formulir Klaim" : activeClaims.length > 0 ? "Klaim sudah diajukan" : "Buka Formulir Klaim"}
                  </button>
                </div>
                {order.requests.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {order.requests.map((request) => (
                      <div key={request.id} className="rounded-lg border border-line px-3 py-2 text-[9.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-ink">
                            {request.type === "claim" ? "Klaim" : "Pembatalan"} · {request.reason}
                          </p>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[8px] font-bold uppercase",
                              request.status === "open"
                                ? "bg-amber-100 text-amber-700"
                                : request.status === "approved"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700",
                            )}
                          >
                            {request.status}
                          </span>
                        </div>
                        {request.description && <p className="mt-0.5 text-ink-faint">{request.description}</p>}
                        {request.orderItemId && (
                          <p className="mt-0.5 text-[8.5px] text-ink-soft">
                            Barang:{" "}
                            <strong className="font-semibold text-ink">
                              {order.items.find((item) => item.id === request.orderItemId)?.nameSnapshot ?? request.orderItemId}
                            </strong>
                          </p>
                        )}
                        {request.evidence && request.evidence.length > 0 && (
                          <p className="mt-0.5 text-[8.5px] text-ink-muted">
                            Bukti: {request.evidence.map((evidence) => evidence.name).join(", ")}
                          </p>
                        )}
                        {request.decision && (
                          <p className="mt-1 rounded bg-surface-low px-2 py-1 text-[8.5px] text-ink-soft">
                            <strong className="font-semibold text-ink">Keputusan admin:</strong> {request.decision}
                            {request.refundAmount ? ` · Refund ${formatIDR(request.refundAmount)}` : ""}
                            {request.deduction ? ` · Potongan ${formatIDR(request.deduction)}` : ""}
                          </p>
                        )}
                        <p className="mt-0.5 text-[8px] text-ink-muted">
                          Diajukan {formatDateTime(request.createdAt)}
                          {request.decidedAt ? ` · Diputuskan ${formatDateTime(request.decidedAt)}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-3">
            {receipt ? (
              <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                <div className="h-1 w-full bg-gradient-to-r from-brand via-teal-500 to-emerald-400" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[8.5px] font-bold uppercase tracking-[0.15em] text-ink-muted">Kuitansi Pembayaran Sah</p>
                      <p className="tnum mt-1 text-sm font-extrabold tracking-wide text-ink">{receipt.receiptNo}</p>
                      <p className="mt-0.5 text-[8.5px] text-ink-faint">Diterbitkan {formatDateTime(receipt.issuedAt)}</p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand ring-1 ring-teal-100">
                      <BadgeCheck className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-dashed border-line bg-surface-low px-2.5 py-2">
                    <div>
                      <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Hash Validasi Escrow</p>
                      <p className="tnum mt-0.5 text-[9px] font-semibold text-ink-soft">{receipt.verificationHash}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[7.5px] font-black uppercase tracking-wider text-white">
                      <Check className="h-2 w-2" /> Lunas
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-[10px]">
                    <div className="flex justify-between text-ink-soft">
                      <span>Subtotal nilai barang</span>
                      <span className="tnum font-semibold">{formatIDR(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink-soft">
                      <span>Handling fee jastip</span>
                      <span className="tnum font-semibold">{formatIDR(order.feeTotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink-soft">
                      <span>Kode unik verifikasi</span>
                      <span className="tnum font-semibold">+{order.uniqueCode}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-end justify-between border-t border-line pt-2.5">
                    <div>
                      <p className="text-[8.5px] font-semibold uppercase tracking-wider text-ink-muted">Total Nilai Pembayaran</p>
                      <p className="text-[8px] text-ink-faint">Biaya barang &amp; fee escrow terverifikasi</p>
                    </div>
                    <p className="tnum text-lg font-extrabold text-ink">{formatIDR(receipt.totalPaid)}</p>
                  </div>

                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface-low px-2.5 py-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-card text-brand ring-1 ring-line">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[9px] font-bold text-ink">E-Kuitansi Digital TitipGo</p>
                      <p className="text-[8px] text-ink-faint">Bukti sah sesuai UU ITE. Diterbitkan TitipGo Escrow Gateway.</p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    <Link href={`/orders/${order.code}/receipt`} className="flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                      <FileText className="h-3 w-3" /> PDF
                    </Link>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Kuitansi ${order.code} · ${receipt.receiptNo} · ${formatIDR(receipt.totalPaid)} · LUNAS TERVERIFIKASI`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
                    >
                      <MessageCircle className="h-3 w-3" /> Kirim WA
                    </a>
                    <Link href={`/orders/${order.code}/receipt`} className="flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                      <Printer className="h-3 w-3" /> Cetak
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong bg-card p-5 text-center shadow-card">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-surface-mid text-ink-faint">
                  <LockKeyhole className="h-5 w-5" />
                </span>
                <p className="mt-2 text-[11px] font-bold text-ink">Kuitansi belum terbit</p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-ink-faint">
                  Kuitansi digital bernomor urut diterbitkan otomatis setelah admin mengonfirmasi pembayaran.
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold text-ink">
                <Landmark className="h-3.5 w-3.5 text-brand" /> Ringkasan Pembayaran
              </h3>
              <div className="mt-2.5 space-y-1.5 text-[9.5px]">
                <div className="flex justify-between">
                  <span className="text-ink-faint">Total tagihan barang</span>
                  <span className="tnum font-semibold text-ink">{formatIDR(order.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">Ongkir domestik</span>
                  <span className="tnum font-semibold text-ink">{order.shippingCost ? formatIDR(order.shippingCost) : "—"}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-line pt-1.5">
                  <span className="font-bold text-ink">Sudah dibayar</span>
                  <span className="tnum font-extrabold text-brand">{formatIDR(paidAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">Metode</span>
                  <span className="font-semibold text-ink">Transfer manual · {itemsPayment?.bank ?? "BCA"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">Kode unik</span>
                  <span className="tnum font-semibold text-brand">+{order.uniqueCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">T&amp;C disetujui</span>
                  <span className="font-semibold text-ink">{order.tncVersion}</span>
                </div>
                {order.refund && (
                  <div className="flex justify-between border-t border-dashed border-line pt-1.5">
                    <span className="text-ink-faint">Refund {order.refund.status === "executed" ? "dieksekusi" : "pending"}</span>
                    <span className="tnum font-bold text-violet-700">{formatIDR(order.refund.amount)}</span>
                  </div>
                )}
              </div>
              {itemsPayment?.proofUrl && (
                <a
                  href={itemsPayment.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 flex items-center justify-between rounded-lg bg-surface-low px-2.5 py-1.5 text-[9px] font-semibold text-ink-soft hover:text-brand"
                >
                  <span className="inline-flex items-center gap-1"><ReceiptText className="h-3 w-3" /> Bukti transfer</span>
                  <span className="text-brand">Lihat</span>
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-gradient-to-br from-brand to-brand-deep p-4 text-white shadow-card">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold">
                <HelpCircle className="h-3.5 w-3.5" /> Butuh bantuan?
              </p>
              <p className="mt-1 text-[9px] leading-relaxed text-teal-50/80">
                Tim CS siap membantu verifikasi pembayaran atau perubahan alamat. Sertakan kode order{" "}
                <strong className="tnum text-white">{order.code}</strong>.
              </p>
              <a
                href={`https://wa.me/628110001111?text=${encodeURIComponent(`Halo TitipGo, saya ingin bertanya tentang order ${order.code}`)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-[9px] font-bold ring-1 ring-white/20 backdrop-blur hover:bg-white/25"
              >
                <MessageCircle className="h-3 w-3" /> Chat CS via WhatsApp
              </a>
            </div>
          </aside>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <Link href="/orders" className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Semua pesanan
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-ink-soft hover:text-brand">
            Lanjut belanja <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </main>

      <PaymentDialog open={paymentOpen} onClose={() => setPaymentOpen(false)} order={order} type={paymentType} />

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} className="sm:max-w-md" labelledBy="cancel-title">
        <div className="p-6 pt-10 sm:pt-8">
          <h2 id="cancel-title" className="text-base font-extrabold text-ink">Ajukan Pembatalan Order</h2>
          <p className="mt-1 text-[10.5px] leading-relaxed text-ink-faint">
            {order.status === "PENDING_PAYMENT"
              ? "Order belum dibayar, pembatalan langsung diproses dan kuota bagasi dilepas."
              : "Setelah dibayar, pembatalan harus disetujui admin. Jika disetujui sebelum barang dibeli, refund dipotong komisi 5% untuk baris di atas Rp100.000."}
          </p>
          <label className="mt-3 block text-[9.5px] font-bold text-ink">Alasan pembatalan</label>
          <textarea
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-[11px] outline-none focus:border-brand"
            placeholder="Contoh: berubah pikiran / salah pilih varian / kebutuhan mendesak"
          />
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setCancelOpen(false)} className="h-10 flex-1 rounded-xl border border-line text-[11px] font-bold text-ink-soft">
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (!cancelReason.trim()) {
                  notify("Alasan pembatalan wajib diisi.");
                  return;
                }
                requestCancellation(order.code, cancelReason.trim());
                setCancelOpen(false);
                setCancelReason("");
              }}
              className="h-10 flex-1 rounded-xl bg-rose-600 text-[11px] font-bold text-white"
            >
              Kirim Permintaan
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={claimOpen} onClose={() => setClaimOpen(false)} className="sm:max-w-lg" labelledBy="claim-title">
        <div className="p-6 pt-10 sm:pt-8">
          <h2 id="claim-title" className="text-base font-extrabold text-ink">Formulir Klaim Barang</h2>
          <p className="mt-1 text-[10.5px] leading-relaxed text-ink-faint">
            Klaim hanya dapat diajukan setelah DELIVERED dan dalam jendela 2x24 jam. Pilih baris barang, lalu sertakan
            foto detail dan video unboxing tanpa cut.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[9px] font-bold text-ink">Barang yang diklaim</label>
              <select value={claimItemId} onChange={(event) => setClaimItemId(event.target.value)} className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px]">
                {claimableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nameSnapshot} · {item.qty} pcs
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[9px] font-bold text-ink">Jenis masalah</label>
              <select value={claimReason} onChange={(event) => setClaimReason(event.target.value)} className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px]">
                {["Barang rusak", "Barang tertukar", "Jumlah kurang", "Barang tidak sesuai", "Lainnya"].map((entry) => (
                  <option key={entry}>{entry}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="mt-2 block text-[9px] font-bold text-ink">Deskripsi masalah</label>
          <textarea
            value={claimDescription}
            onChange={(event) => setClaimDescription(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 text-[11px] outline-none focus:border-brand"
            placeholder="Jelaskan kondisi barang, jumlah yang kurang, atau ketidaksesuaian."
          />

          <div className="mt-2 rounded-xl border border-dashed border-line-strong bg-surface-low/50 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-bold text-ink">Bukti foto / video</p>
              <label className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                + Pilih file
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    const next = [...claimEvidence];
                    let photos = next.filter((entry) => entry.kind === "photo").length;
                    let videos = next.filter((entry) => entry.kind === "video").length;
                    let rejected = "";
                    for (const file of files) {
                      const kind = file.type.startsWith("image/")
                        ? "photo"
                        : file.type.startsWith("video/")
                          ? "video"
                          : null;
                      if (!kind) {
                        rejected = "Format harus JPG/PNG/WebP/MP4/WebM.";
                        continue;
                      }
                      if (kind === "photo" && (photos >= 5 || file.size > 5 * 1024 * 1024)) {
                        rejected = "Maksimal 5 foto, masing-masing 5 MB.";
                        continue;
                      }
                      if (kind === "video" && (videos >= 1 || file.size > 50 * 1024 * 1024)) {
                        rejected = "Maksimal 1 video, ukuran 50 MB.";
                        continue;
                      }
                      if (kind === "photo") photos += 1;
                      if (kind === "video") videos += 1;
                      next.push({
                        id: `evidence-${Math.random().toString(36).slice(2, 9)}`,
                        name: file.name,
                        kind,
                        size: file.size,
                        mime: file.type,
                      });
                    }
                    setClaimEvidence(next);
                    if (rejected) notify(rejected);
                  }}
                />
              </label>
            </div>
            {claimEvidence.length === 0 ? (
              <p className="mt-2 text-[8.5px] leading-relaxed text-ink-muted">
                Wajib minimal 1 bukti. Foto maksimal 5, video unboxing maksimal 1 (50 MB).
              </p>
            ) : (
              <div className="mt-2 space-y-1">
                {claimEvidence.map((evidence) => (
                  <div key={evidence.id} className="flex items-center gap-2 rounded-lg bg-card px-2 py-1.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-brand-soft text-[8px] font-bold uppercase text-brand">
                      {evidence.kind === "photo" ? "IMG" : evidence.kind === "video" ? "VID" : "FILE"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[8.5px] font-semibold text-ink">{evidence.name}</p>
                      <p className="text-[7.5px] text-ink-muted">
                        {evidence.kind} · {((evidence.size ?? 0) / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClaimEvidence((current) => current.filter((entry) => entry.id !== evidence.id))}
                      className="rounded px-1 text-[10px] font-bold text-ink-muted hover:text-rose-500"
                      aria-label={`Hapus ${evidence.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                setClaimEvidence([
                  { id: "demo-photo-1", name: "foto_kemasan_rusak.jpg", kind: "photo", size: 420000, mime: "image/jpeg" },
                  { id: "demo-video-1", name: "video_unboxing.mp4", kind: "video", size: 12400000, mime: "video/mp4" },
                ])
              }
              className="mt-1.5 text-[8.5px] font-semibold text-brand hover:underline"
            >
              Gunakan bukti contoh (demo)
            </button>
          </div>

          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setClaimOpen(false)} className="h-10 flex-1 rounded-xl border border-line text-[11px] font-bold text-ink-soft">Batal</button>
            <button
              type="button"
              onClick={() => {
                if (!claimItemId) {
                  notify("Pilih barang yang diklaim.");
                  return;
                }
                if (!claimDescription.trim()) {
                  notify("Deskripsi klaim wajib diisi.");
                  return;
                }
                if (claimEvidence.length === 0) {
                  notify("Sertakan minimal 1 bukti foto/video.");
                  return;
                }
                submitClaim(order.code, {
                  orderItemId: claimItemId,
                  reason: claimReason,
                  description: claimDescription.trim(),
                  evidence: claimEvidence,
                });
                setClaimOpen(false);
                setClaimDescription("");
                setClaimEvidence([]);
                setClaimItemId("");
              }}
              className="h-10 flex-1 rounded-xl bg-brand text-[11px] font-bold text-white"
            >
              Kirim Klaim
            </button>
          </div>
        </div>
      </Modal>

      <SiteFooter />
    </>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  note: string;
  tone: "brand" | "amber";
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-3 shadow-card">
      <div className="flex items-center gap-1.5">
        <span className={cn("flex h-6 w-6 items-center justify-center rounded-md", tone === "amber" ? "bg-amber-50 text-amber-600" : "bg-teal-50 text-brand")}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-[8px] font-bold uppercase tracking-[0.1em] text-ink-muted">{label}</span>
      </div>
      <p className="mt-1.5 text-[11.5px] font-extrabold text-ink">{value}</p>
      <p className="mt-0.5 text-[8.5px] leading-relaxed text-ink-faint">{note}</p>
    </div>
  );
}
