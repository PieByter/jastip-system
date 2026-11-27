export type Role = "buyer" | "admin";

export type Currency = "JPY" | "THB" | "KRW";

export type TripStatus =
  | "draft"
  | "open"
  | "closed"
  | "purchasing"
  | "in_transit"
  | "arrived"
  | "completed";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAYMENT_SUBMITTED"
  | "PAID"
  | "PURCHASING"
  | "IN_TRANSIT"
  | "ARRIVED"
  | "AWAITING_SHIPPING_PAYMENT"
  | "READY_TO_HANDOVER"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export type FulfillmentStatus = "pending" | "purchased" | "substituted" | "unavailable";

export type PaymentStatus = "pending" | "submitted" | "confirmed" | "rejected";

export type PaymentType = "items" | "shipping";

export type HandoverMethod = "courier" | "local_courier" | "pickup";

export type RequestType = "cancel" | "claim";

export type RequestStatus = "open" | "approved" | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarTone: string;
}

export interface Address {
  label: string;
  recipient: string;
  phone: string;
  line: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface Trip {
  id: string;
  code: string;
  title: string;
  batch: string;
  country: string;
  countryCode: string;
  flag: string;
  city: string;
  status: TripStatus;
  orderCutoffAt: string;
  departAt: string;
  etaMin: string;
  etaMax: string;
  fxRate: number;
  fxCurrency: Currency;
  capacityKg: number;
  usedKg: number;
  heroCopy: string;
  isFeatured: boolean;
}

export interface ItemVariant {
  id: string;
  label: string;
  priceIdrOverride?: number;
  quota?: number;
  sold?: number;
}

export interface Item {
  id: string;
  slug: string;
  tripId: string;
  name: string;
  brand: string;
  description: string;
  category: string;
  store: string;
  country: string;
  countryCode: string;
  flag: string;
  city: string;
  currency: Currency;
  priceForeign: number;
  priceIdr: number;
  feePct: number;
  quota: number;
  sold: number;
  image: string;
  weightKg: number;
  badge?: string;
  isActive: boolean;
  deletedAt?: string;
  images?: string[];
  variants: ItemVariant[];
  updatedAt: string;
}

export interface CartLine {
  itemId: string;
  variantId?: string;
  qty: number;
}

export interface OrderItem {
  id: string;
  itemId: string;
  variantId?: string;
  variantLabel?: string;
  nameSnapshot: string;
  brand: string;
  image: string;
  store: string;
  country: string;
  flag: string;
  currency: Currency;
  priceForeign: number;
  fxRateSnapshot: number;
  unitPriceIdr: number;
  qty: number;
  weightKg: number;
  fulfillmentStatus: FulfillmentStatus;
  purchasedQty?: number;
  actualPriceForeign?: number;
}

export interface Payment {
  id: string;
  type: PaymentType;
  method: "transfer" | "credit";
  bank?: string;
  amount: number;
  status: PaymentStatus;
  proofUrl?: string;
  proofName?: string;
  sender?: string;
  transferTime?: string;
  submittedAt?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  rejectReason?: string;
  providerRef?: string;
}

export interface Receipt {
  receiptNo: string;
  issuedAt: string;
  verificationHash: string;
  totalPaid: number;
  shareToken?: string;
  shareExpiresAt?: string;
  revokedAt?: string;
}

export interface OrderEvent {
  id: string;
  type:
    | "created"
    | "proof_submitted"
    | "paid"
    | "purchasing"
    | "in_transit"
    | "arrived"
    | "shipping_cost"
    | "shipping_submitted"
    | "ready_to_handover"
    | "shipped"
    | "delivered"
    | "completed"
    | "cancelled"
    | "claim"
    | "eta"
    | "allocation";
  title: string;
  description?: string;
  at: string;
  actor?: string;
}

export interface RequestEvidence {
  id: string;
  name: string;
  kind: "photo" | "video" | "file";
  url?: string;
  size?: number;
  mime?: string;
}

export interface OrderRequest {
  id: string;
  type: RequestType;
  status: RequestStatus;
  orderItemId?: string;
  reason: string;
  description?: string;
  evidence?: RequestEvidence[];
  createdAt: string;
  decision?: string;
  refundAmount?: number;
  deduction?: number;
  decidedAt?: string;
  decidedBy?: string;
}

export interface OrderRefund {
  amount: number;
  deduction?: number;
  status: "pending" | "executed";
  proofName?: string;
  requestedAt: string;
  executedAt?: string;
  executedBy?: string;
  note?: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entity: "item" | "trip" | "order" | "payment" | "shipping" | "request" | "refund" | "settings" | "system";
  entityId: string;
  summary: string;
  diff?: Record<string, unknown>;
  createdAt: string;
}

export type ItemDraft = {
  name: string;
  brand: string;
  description: string;
  category: string;
  store: string;
  tripId: string;
  currency: Currency;
  priceForeign: number;
  priceIdr: number;
  feePct: number;
  quota: number;
  weightKg: number;
  image: string;
  images?: string[];
  badge?: string;
  isActive: boolean;
  slug?: string;
  variants?: ItemVariant[];
};

export type TripDraft = {
  title: string;
  code: string;
  batch: string;
  country: string;
  countryCode: string;
  flag: string;
  city: string;
  status: TripStatus;
  orderCutoffAt: string;
  departAt: string;
  etaMin: string;
  etaMax: string;
  fxRate: number;
  fxCurrency: Currency;
  capacityKg: number;
  usedKg: number;
  heroCopy: string;
  isFeatured: boolean;
};

export interface Shipment {
  method: HandoverMethod;
  courier?: string;
  trackingNo?: string;
  shippingCost?: number;
  costNote?: string;
  shippedAt?: string;
  deliveredAt?: string;
}

export interface Order {
  id: string;
  code: string;
  userId: string;
  buyerName: string;
  buyerPhone: string;
  tripId: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  feeTotal: number;
  uniqueCode: number;
  total: number;
  shippingCost?: number;
  handoverMethod: HandoverMethod;
  address: Address;
  tncVersion: string;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  completedAt?: string;
  shipment: Shipment;
  payments: Payment[];
  receipt?: Receipt;
  refund?: OrderRefund;
  events: OrderEvent[];
  requests: OrderRequest[];
}

export interface Settings {
  defaultFeePct: number;
  cancellationFeePct: number;
  cancellationThresholdIdr: number;
  claimWindowHours: number;
  paymentExpiryHours: number;
  shippingPaymentDeadlineHours: number;
}

export interface AppState {
  currentUserId: string | null;
  users: User[];
  addresses: Record<string, Address>;
  cart: CartLine[];
  orders: Order[];
  trips: Trip[];
  items: Item[];
  settings: Settings;
  auditLogs: AuditLog[];
}
