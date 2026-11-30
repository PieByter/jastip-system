/**
 * Skema database TitipGo (Postgres / Supabase).
 *
 * Aturan penting:
 * - Uang IDR disimpan sebagai `bigint` (rupiah utuh), mata uang asing sebagai
 *   `numeric(14,2)`. Jangan memakai float.
 * - Semua harga di-snapshot ke `order_items` saat checkout.
 * - `order_events` dan `audit_logs` bersifat append-only.
 * - Tabel `auth.*` dimiliki Supabase; kita hanya mereferensikannya.
 */
import { desc, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const roleEnum = pgEnum("role", ["buyer", "admin", "staff"]);
export const tripStatusEnum = pgEnum("trip_status", [
  "draft",
  "open",
  "closed",
  "purchasing",
  "in_transit",
  "arrived",
  "completed",
]);
export const orderStatusEnum = pgEnum("order_status", [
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
  "EXPIRED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
]);
export const fulfillmentStatusEnum = pgEnum("fulfillment_status", [
  "pending",
  "purchased",
  "substituted",
  "unavailable",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "submitted",
  "confirmed",
  "rejected",
  "expired",
]);
export const paymentTypeEnum = pgEnum("payment_type", ["items", "shipping"]);
export const paymentMethodEnum = pgEnum("payment_method", [
  "transfer",
  "credit",
  "gateway",
]);
export const handoverMethodEnum = pgEnum("handover_method", [
  "courier",
  "local_courier",
  "pickup",
  "cod",
]);
export const requestTypeEnum = pgEnum("request_type", ["cancel", "claim"]);
export const requestStatusEnum = pgEnum("request_status", [
  "open",
  "approved",
  "rejected",
  "cancelled",
]);
export const evidenceKindEnum = pgEnum("evidence_kind", [
  "photo",
  "video",
  "file",
]);
export const refundStatusEnum = pgEnum("refund_status", [
  "pending",
  "executed",
  "rejected",
]);
export const refundDestinationEnum = pgEnum("refund_destination", [
  "bank",
  "credit",
]);
export const creditDirectionEnum = pgEnum("credit_direction", [
  "credit",
  "debit",
]);
export const auditEntityEnum = pgEnum("audit_entity", [
  "item",
  "trip",
  "order",
  "payment",
  "shipping",
  "request",
  "refund",
  "settings",
  "system",
  "profile",
  "credit",
  "receipt",
]);
export const currencyEnum = pgEnum("currency", [
  "IDR",
  "JPY",
  "THB",
  "KRW",
  "USD",
  "EUR",
  "SGD",
  "AUD",
  "GBP",
  "CNY",
  "HKD",
]);
export const availabilityTypeEnum = pgEnum("availability_type", [
  "preorder",
  "ready_stock",
]);
export const feeTypeEnum = pgEnum("fee_type", ["percentage", "flat"]);
export const orderEventTypeEnum = pgEnum("order_event_type", [
  "created",
  "proof_submitted",
  "payment_rejected",
  "paid",
  "purchasing",
  "in_transit",
  "arrived",
  "shipping_cost",
  "shipping_submitted",
  "ready_to_handover",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "expired",
  "claim",
  "refund",
  "eta",
  "allocation",
]);

// ---------------------------------------------------------------------------
// Tipe jsonb
// ---------------------------------------------------------------------------
export type AddressSnapshot = {
  label: string;
  recipient: string;
  phone: string;
  line: string;
  city: string;
  province: string;
  postalCode: string;
};

// ---------------------------------------------------------------------------
// Profil & alamat
// ---------------------------------------------------------------------------
export const profiles = pgTable(
  "profiles",
  {
    // FK ke auth.users ditambahkan di `supabase/migrations` karena tabel auth
    // dimiliki Supabase dan tidak boleh dikelola Drizzle.
    id: uuid("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    role: roleEnum("role").notNull().default("buyer"),
    avatarTone: text("avatar_tone"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("profiles_role_idx").on(t.role),
    uniqueIndex("profiles_email_lower_uq").on(sql`lower(${t.email})`),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    line: text("line").notNull(),
    city: text("city").notNull(),
    province: text("province").notNull(),
    postalCode: text("postal_code").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("addresses_user_idx").on(t.userId),
    uniqueIndex("addresses_one_default_per_user_uq")
      .on(t.userId)
      .where(sql`${t.isDefault}`),
  ],
);

// ---------------------------------------------------------------------------
// Lokasi, trip, katalog
// ---------------------------------------------------------------------------
export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    countryCode: text("country_code").notNull(),
    countryName: text("country_name").notNull(),
    city: text("city"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("locations_country_city_uq").on(
      t.countryCode,
      sql`coalesce(${t.city}, '')`,
    ),
    index("locations_country_idx").on(t.countryCode),
  ],
);

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    title: text("title").notNull(),
    batch: text("batch").notNull(),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    status: tripStatusEnum("status").notNull().default("draft"),
    orderCutoffAt: timestamp("order_cutoff_at", { withTimezone: true }).notNull(),
    departAt: timestamp("depart_at", { withTimezone: true }).notNull(),
    etaMin: timestamp("eta_min", { withTimezone: true }).notNull(),
    etaMax: timestamp("eta_max", { withTimezone: true }).notNull(),
    fxRate: numeric("fx_rate", { precision: 14, scale: 4, mode: "number" })
      .notNull()
      .default(1),
    fxCurrency: currencyEnum("fx_currency").notNull(),
    capacityKg: numeric("capacity_kg", {
      precision: 8,
      scale: 2,
      mode: "number",
    })
      .notNull()
      .default(0),
    usedKg: numeric("used_kg", { precision: 8, scale: 2, mode: "number" })
      .notNull()
      .default(0),
    heroCopy: text("hero_copy"),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("trips_code_uq").on(t.code),
    index("trips_status_cutoff_idx").on(t.status, t.orderCutoffAt),
    index("trips_location_idx").on(t.locationId),
    check("trips_eta_range_check", sql`${t.etaMax} >= ${t.etaMin}`),
    check("trips_capacity_check", sql`${t.capacityKg} >= 0`),
  ],
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "restrict" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    availabilityType: availabilityTypeEnum("availability_type")
      .notNull()
      .default("preorder"),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull(),
    store: text("store").notNull(),
    currency: currencyEnum("currency").notNull(),
    priceForeign: numeric("price_foreign", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    priceIdr: bigint("price_idr", { mode: "number" }).notNull(),
    feeType: feeTypeEnum("fee_type"),
    feeValue: numeric("fee_value", {
      precision: 6,
      scale: 2,
      mode: "number",
    }),
    quota: integer("quota"),
    reservedQty: integer("reserved_qty").notNull().default(0),
    weightKg: numeric("weight_kg", {
      precision: 8,
      scale: 2,
      mode: "number",
    })
      .notNull()
      .default(0),
    badge: text("badge"),
    isActive: boolean("is_active").notNull().default(true),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("items_slug_uq").on(t.slug),
    index("items_active_location_created_idx")
      .on(t.isActive, t.locationId, desc(t.createdAt))
      .where(sql`${t.deletedAt} is null`),
    index("items_trip_idx").on(t.tripId),
    index("items_category_idx").on(t.category),
    check("items_reserved_qty_check", sql`${t.reservedQty} >= 0`),
    check(
      "items_quota_check",
      sql`${t.quota} is null or ${t.reservedQty} <= ${t.quota}`,
    ),
    check("items_price_check", sql`${t.priceIdr} >= 0`),
  ],
);

export const itemVariants = pgTable(
  "item_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    sku: text("sku"),
    priceForeignOverride: numeric("price_foreign_override", {
      precision: 14,
      scale: 2,
      mode: "number",
    }),
    priceIdrOverride: bigint("price_idr_override", { mode: "number" }),
    quota: integer("quota"),
    reservedQty: integer("reserved_qty").notNull().default(0),
    position: integer("position").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("item_variants_item_label_uq").on(t.itemId, t.label),
    index("item_variants_item_idx").on(t.itemId),
    check("item_variants_reserved_qty_check", sql`${t.reservedQty} >= 0`),
    check(
      "item_variants_quota_check",
      sql`${t.quota} is null or ${t.reservedQty} <= ${t.quota}`,
    ),
  ],
);

export const itemImages = pgTable(
  "item_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull(),
    alt: text("alt"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("item_images_item_position_idx").on(t.itemId, t.position),
    uniqueIndex("item_images_item_position_uq").on(t.itemId, t.position),
  ],
);

// ---------------------------------------------------------------------------
// Keranjang
// ---------------------------------------------------------------------------
export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => itemVariants.id, {
      onDelete: "cascade",
    }),
    qty: integer("qty").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("cart_items_user_idx").on(t.userId),
    uniqueIndex("cart_items_user_item_variant_uq")
      .on(t.userId, t.itemId, t.variantId)
      .where(sql`${t.variantId} is not null`),
    uniqueIndex("cart_items_user_item_no_variant_uq")
      .on(t.userId, t.itemId)
      .where(sql`${t.variantId} is null`),
    check("cart_items_qty_check", sql`${t.qty} > 0`),
  ],
);

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "restrict" }),
    status: orderStatusEnum("status").notNull().default("PENDING_PAYMENT"),
    subtotal: bigint("subtotal", { mode: "number" }).notNull(),
    feeTotal: bigint("fee_total", { mode: "number" }).notNull().default(0),
    shippingCost: bigint("shipping_cost", { mode: "number" }),
    uniqueCode: integer("unique_code").notNull(),
    total: bigint("total", { mode: "number" }).notNull(),
    handoverMethod: handoverMethodEnum("handover_method")
      .notNull()
      .default("courier"),
    addressSnapshot: jsonb("address_snapshot")
      .$type<AddressSnapshot>()
      .notNull(),
    tncVersion: text("tnc_version").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    version: integer("version").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_code_uq").on(t.code),
    index("orders_user_created_idx").on(t.userId, desc(t.createdAt)),
    index("orders_trip_status_idx").on(t.tripId, t.status),
    index("orders_status_expires_idx").on(t.status, t.expiresAt),
    check("orders_total_check", sql`${t.total} >= 0`),
    check("orders_unique_code_check", sql`${t.uniqueCode} between 0 and 999`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    variantId: uuid("variant_id").references(() => itemVariants.id, {
      onDelete: "set null",
    }),
    variantLabel: text("variant_label"),
    nameSnapshot: text("name_snapshot").notNull(),
    brandSnapshot: text("brand_snapshot").notNull(),
    imageSnapshot: text("image_snapshot"),
    storeSnapshot: text("store_snapshot").notNull(),
    countrySnapshot: text("country_snapshot").notNull(),
    flagSnapshot: text("flag_snapshot"),
    currencySnapshot: currencyEnum("currency_snapshot").notNull(),
    priceForeignSnapshot: numeric("price_foreign_snapshot", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    fxRateSnapshot: numeric("fx_rate_snapshot", {
      precision: 14,
      scale: 4,
      mode: "number",
    }).notNull(),
    unitPriceIdr: bigint("unit_price_idr", { mode: "number" }).notNull(),
    qty: integer("qty").notNull(),
    weightKg: numeric("weight_kg", {
      precision: 8,
      scale: 2,
      mode: "number",
    })
      .notNull()
      .default(0),
    fulfillmentStatus: fulfillmentStatusEnum("fulfillment_status")
      .notNull()
      .default("pending"),
    purchasedQty: integer("purchased_qty"),
    actualPriceForeign: numeric("actual_price_foreign", {
      precision: 14,
      scale: 2,
      mode: "number",
    }),
    actualPriceIdr: bigint("actual_price_idr", { mode: "number" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_item_idx").on(t.itemId),
    check("order_items_qty_check", sql`${t.qty} > 0`),
    check(
      "order_items_purchased_qty_check",
      sql`${t.purchasedQty} is null or ${t.purchasedQty} >= 0`,
    ),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: paymentTypeEnum("type").notNull(),
    method: paymentMethodEnum("method").notNull().default("transfer"),
    bank: text("bank"),
    amount: bigint("amount", { mode: "number" }).notNull(),
    status: paymentStatusEnum("status").notNull().default("pending"),
    proofPath: text("proof_path"),
    proofName: text("proof_name"),
    sender: text("sender"),
    transferTime: timestamp("transfer_time", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    confirmedBy: uuid("confirmed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    rejectReason: text("reject_reason"),
    providerRef: text("provider_ref"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("payments_order_idx").on(t.orderId),
    index("payments_status_submitted_idx").on(t.status, t.submittedAt),
    uniqueIndex("payments_provider_ref_uq").on(t.providerRef),
    check("payments_amount_check", sql`${t.amount} >= 0`),
  ],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: orderEventTypeEnum("type").notNull(),
    fromStatus: orderStatusEnum("from_status"),
    toStatus: orderStatusEnum("to_status"),
    title: text("title").notNull(),
    description: text("description"),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    meta: jsonb("meta").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("order_events_order_created_idx").on(t.orderId, t.createdAt)],
);

export const shipments = pgTable(
  "shipments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    method: handoverMethodEnum("method").notNull().default("courier"),
    courier: text("courier"),
    trackingNo: text("tracking_no"),
    shippingCost: bigint("shipping_cost", { mode: "number" }),
    costNote: text("cost_note"),
    deliveredProofPath: text("delivered_proof_path"),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("shipments_order_uq").on(t.orderId),
    index("shipments_tracking_idx").on(t.trackingNo),
  ],
);

// ---------------------------------------------------------------------------
// Pembatalan, klaim, refund
// ---------------------------------------------------------------------------
export const orderRequests = pgTable(
  "order_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: uuid("order_item_id").references(() => orderItems.id, {
      onDelete: "set null",
    }),
    type: requestTypeEnum("type").notNull(),
    status: requestStatusEnum("status").notNull().default("open"),
    reason: text("reason").notNull(),
    description: text("description"),
    decision: text("decision"),
    refundAmount: bigint("refund_amount", { mode: "number" }),
    deduction: bigint("deduction", { mode: "number" }),
    decidedBy: uuid("decided_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("order_requests_order_idx").on(t.orderId),
    index("order_requests_status_idx").on(t.status, t.createdAt),
    // Satu klaim aktif per baris order.
    uniqueIndex("order_requests_one_open_claim_per_line_uq")
      .on(t.orderId, t.orderItemId)
      .where(
        sql`${t.type} = 'claim' and ${t.status} = 'open' and ${t.orderItemId} is not null`,
      ),
    check(
      "order_requests_refund_amount_check",
      sql`${t.refundAmount} is null or ${t.refundAmount} >= 0`,
    ),
  ],
);

export const requestEvidence = pgTable(
  "request_evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => orderRequests.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull(),
    kind: evidenceKindEnum("kind").notNull(),
    mime: text("mime"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    sha256: text("sha256"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("request_evidence_request_idx").on(t.requestId),
    index("request_evidence_sha256_idx").on(t.sha256),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").references(() => orderRequests.id, {
      onDelete: "set null",
    }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    deduction: bigint("deduction", { mode: "number" }),
    status: refundStatusEnum("status").notNull().default("pending"),
    destination: refundDestinationEnum("destination")
      .notNull()
      .default("bank"),
    // Data rekening terenkripsi; hapus setelah refund selesai (UU PDP).
    accountEnc: text("account_enc"),
    proofPath: text("proof_path"),
    note: text("note"),
    requestedAt: timestamp("requested_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    executedAt: timestamp("executed_at", { withTimezone: true }),
    executedBy: uuid("executed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("refunds_order_idx").on(t.orderId),
    index("refunds_status_idx").on(t.status, t.requestedAt),
    check("refunds_amount_check", sql`${t.amount} >= 0`),
  ],
);

// ---------------------------------------------------------------------------
// Kuitansi & kredit
// ---------------------------------------------------------------------------
export const receipts = pgTable(
  "receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    receiptNo: text("receipt_no").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    verificationHash: text("verification_hash").notNull(),
    totalPaid: bigint("total_paid", { mode: "number" }).notNull(),
    shareTokenHash: text("share_token_hash"),
    shareExpiresAt: timestamp("share_expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    replacesId: uuid("replaces_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("receipts_payment_uq").on(t.paymentId),
    uniqueIndex("receipts_receipt_no_uq").on(t.receiptNo),
    uniqueIndex("receipts_verification_hash_uq").on(t.verificationHash),
    uniqueIndex("receipts_share_token_hash_uq").on(t.shareTokenHash),
    foreignKey({
      columns: [t.replacesId],
      foreignColumns: [t.id],
      name: "receipts_replaces_id_fk",
    }).onDelete("set null"),
    check("receipts_total_paid_check", sql`${t.totalPaid} >= 0`),
  ],
);

export const creditAccounts = pgTable(
  "credit_accounts",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "restrict" }),
    balance: bigint("balance", { mode: "number" }).notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("credit_accounts_balance_check", sql`${t.balance} >= 0`)],
);

export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    direction: creditDirectionEnum("direction").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    refType: text("ref_type"),
    refId: uuid("ref_id"),
    reason: text("reason").notNull(),
    createdBy: uuid("created_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("credit_ledger_user_created_idx").on(t.userId, desc(t.createdAt)),
    check("credit_ledger_amount_check", sql`${t.amount} > 0`),
  ],
);

// ---------------------------------------------------------------------------
// Audit & pengaturan
// ---------------------------------------------------------------------------
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name").notNull(),
    action: text("action").notNull(),
    entity: auditEntityEnum("entity").notNull(),
    entityId: text("entity_id").notNull(),
    summary: text("summary").notNull(),
    diff: jsonb("diff").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("audit_logs_created_idx").on(desc(t.createdAt)),
    index("audit_logs_entity_idx").on(t.entity, t.entityId),
    index("audit_logs_actor_idx").on(t.actorId),
  ],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: uuid("updated_by").references(() => profiles.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// Tipe inferensi
// ---------------------------------------------------------------------------
export type Profile = typeof profiles.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type Item = typeof items.$inferSelect;
export type ItemVariant = typeof itemVariants.$inferSelect;
export type ItemImage = typeof itemImages.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type Shipment = typeof shipments.$inferSelect;
export type OrderRequest = typeof orderRequests.$inferSelect;
export type RequestEvidence = typeof requestEvidence.$inferSelect;
export type Refund = typeof refunds.$inferSelect;
export type Receipt = typeof receipts.$inferSelect;
export type CreditAccount = typeof creditAccounts.$inferSelect;
export type CreditLedgerEntry = typeof creditLedger.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Setting = typeof settings.$inferSelect;
