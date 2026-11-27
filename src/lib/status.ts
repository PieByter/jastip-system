import type { FulfillmentStatus, OrderStatus, TripStatus } from "./types";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PAYMENT_SUBMITTED: "Menunggu Verifikasi",
  PAID: "Pembayaran Lunas",
  PURCHASING: "Sedang Dibelanja",
  IN_TRANSIT: "Dalam Pengiriman",
  ARRIVED: "Tiba di Jakarta Hub",
  AWAITING_SHIPPING_PAYMENT: "Menunggu Ongkir",
  READY_TO_HANDOVER: "Siap Diserahkan",
  SHIPPED: "Dikirim Kurir",
  DELIVERED: "Barang Diterima",
  COMPLETED: "Selesai",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  REFUND_PENDING: "Refund Diproses",
  REFUNDED: "Sudah Direfund",
};

type Tone = "amber" | "teal" | "indigo" | "sky" | "violet" | "emerald" | "green" | "rose" | "slate";

const TONE_CLASS: Record<Tone, string> = {
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  teal: "bg-teal-50 text-teal-700 border-teal-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  sky: "bg-sky-50 text-sky-700 border-sky-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  green: "bg-green-50 text-green-700 border-green-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  slate: "bg-surface-mid text-ink-faint border-line",
};

const TONE_DOT: Record<Tone, string> = {
  amber: "bg-amber-500",
  teal: "bg-teal-600",
  indigo: "bg-indigo-500",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  green: "bg-green-600",
  rose: "bg-rose-500",
  slate: "bg-slate-400",
};

const ORDER_TONE: Record<OrderStatus, Tone> = {
  PENDING_PAYMENT: "amber",
  PAYMENT_SUBMITTED: "amber",
  PAID: "teal",
  PURCHASING: "indigo",
  IN_TRANSIT: "sky",
  ARRIVED: "violet",
  AWAITING_SHIPPING_PAYMENT: "amber",
  READY_TO_HANDOVER: "emerald",
  SHIPPED: "teal",
  DELIVERED: "green",
  COMPLETED: "green",
  EXPIRED: "slate",
  CANCELLED: "rose",
  REFUND_PENDING: "rose",
  REFUNDED: "rose",
};

export function orderStatusClasses(status: OrderStatus) {
  const tone = ORDER_TONE[status];
  return { badge: TONE_CLASS[tone], dot: TONE_DOT[tone] };
}

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  draft: "Draft",
  open: "Open Pre-Order",
  closed: "Order Ditutup",
  purchasing: "Purchasing On-Site",
  in_transit: "In Transit",
  arrived: "Arrived at Hub",
  completed: "Selesai",
};

export const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  pending: "Belum Dibeli",
  purchased: "Sudah Dibeli",
  substituted: "Diganti",
  unavailable: "Kosong",
};

const FULFILLMENT_TONE: Record<FulfillmentStatus, Tone> = {
  pending: "slate",
  purchased: "emerald",
  substituted: "amber",
  unavailable: "rose",
};

export function fulfillmentClasses(status: FulfillmentStatus) {
  const tone = FULFILLMENT_TONE[status];
  return { badge: TONE_CLASS[tone], dot: TONE_DOT[tone] };
}

export function toneClasses(tone: Tone) {
  return { badge: TONE_CLASS[tone], dot: TONE_DOT[tone] };
}

export const STATUS_ORDER: OrderStatus[] = [
  "PENDING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "PAID",
  "PURCHASING",
  "IN_TRANSIT",
  "ARRIVED",
  "AWAITING_SHIPPING_PAYMENT",
  "READY_TO_HANDOVER",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
];

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["PAYMENT_SUBMITTED", "EXPIRED", "CANCELLED"],
  PAYMENT_SUBMITTED: ["PAID", "PENDING_PAYMENT"],
  PAID: ["PURCHASING", "CANCELLED", "REFUND_PENDING", "REFUNDED"],
  PURCHASING: ["IN_TRANSIT", "CANCELLED", "REFUND_PENDING", "REFUNDED"],
  IN_TRANSIT: ["ARRIVED", "CANCELLED", "REFUND_PENDING", "REFUNDED"],
  ARRIVED: ["AWAITING_SHIPPING_PAYMENT", "READY_TO_HANDOVER", "CANCELLED", "REFUND_PENDING", "REFUNDED"],
  AWAITING_SHIPPING_PAYMENT: ["READY_TO_HANDOVER", "REFUND_PENDING", "REFUNDED"],
  READY_TO_HANDOVER: ["SHIPPED", "REFUND_PENDING", "REFUNDED"],
  SHIPPED: ["DELIVERED", "REFUND_PENDING", "REFUNDED"],
  DELIVERED: ["COMPLETED", "REFUND_PENDING", "REFUNDED"],
  COMPLETED: [],
  EXPIRED: [],
  CANCELLED: [],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export const STATUS_RANK: Record<OrderStatus, number> = {
  PENDING_PAYMENT: 1,
  PAYMENT_SUBMITTED: 2,
  PAID: 3,
  PURCHASING: 4,
  IN_TRANSIT: 5,
  ARRIVED: 6,
  AWAITING_SHIPPING_PAYMENT: 7,
  READY_TO_HANDOVER: 8,
  SHIPPED: 9,
  DELIVERED: 10,
  COMPLETED: 11,
  EXPIRED: 0,
  CANCELLED: 0,
  REFUND_PENDING: 0,
  REFUNDED: 0,
};

export const TIMELINE_STEPS = [
  { key: "created", label: "Order Dibuat & Reservasi Kuota", short: "Order dibuat" },
  { key: "paid", label: "Pembayaran Titipan Dikonfirmasi", short: "Pembayaran" },
  { key: "purchasing", label: "Dibelanjakan di Overseas", short: "Belanja" },
  { key: "in_transit", label: "In Transit: Penerbangan", short: "In transit" },
  { key: "arrived", label: "Barang Tiba di Sortir Hub", short: "Tiba di hub" },
  { key: "shipped", label: "Pelunasan Ongkir & Penyerahan Kurir", short: "Ongkir & kirim" },
  { key: "delivered", label: "Barang Diterima & Jendela Klaim", short: "Diterima" },
] as const;

export function currentStepIndex(status: OrderStatus): number {
  switch (status) {
    case "PENDING_PAYMENT":
      return 0;
    case "PAYMENT_SUBMITTED":
      return 1;
    case "PAID":
      return 1;
    case "PURCHASING":
      return 2;
    case "IN_TRANSIT":
      return 3;
    case "ARRIVED":
      return 4;
    case "AWAITING_SHIPPING_PAYMENT":
      return 5;
    case "READY_TO_HANDOVER":
      return 5;
    case "SHIPPED":
      return 5;
    case "DELIVERED":
      return 6;
    case "COMPLETED":
      return 7;
    default:
      return 0;
  }
}
