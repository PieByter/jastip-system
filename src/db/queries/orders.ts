import "server-only";

import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  locations,
  orderEvents,
  orderItems,
  orderRequests,
  orders,
  payments,
  receipts,
  refunds,
  requestEvidence,
  shipments,
  trips,
} from "@/db/schema";

export async function listOrdersForUser(userId: string, limit = 50) {
  const db = getDb();

  return db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      subtotal: orders.subtotal,
      feeTotal: orders.feeTotal,
      shippingCost: orders.shippingCost,
      uniqueCode: orders.uniqueCode,
      total: orders.total,
      createdAt: orders.createdAt,
      expiresAt: orders.expiresAt,
      paidAt: orders.paidAt,
      tripId: trips.id,
      tripCode: trips.code,
      tripTitle: trips.title,
      countryName: locations.countryName,
      city: locations.city,
    })
    .from(orders)
    .innerJoin(trips, eq(orders.tripId, trips.id))
    .innerJoin(locations, eq(trips.locationId, locations.id))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}

export async function listOrdersForAdmin(filters: {
  status?: (typeof orders.$inferSelect)["status"];
  tripId?: string;
  limit?: number;
} = {}) {
  const db = getDb();
  const conditions: SQL[] = [];

  if (filters.status) {
    conditions.push(eq(orders.status, filters.status));
  }

  if (filters.tripId) {
    conditions.push(eq(orders.tripId, filters.tripId));
  }

  return db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      userId: orders.userId,
      total: orders.total,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      tripCode: trips.code,
      tripTitle: trips.title,
    })
    .from(orders)
    .innerJoin(trips, eq(orders.tripId, trips.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(Math.min(Math.max(filters.limit ?? 100, 1), 200));
}

/**
 * Detail order untuk buyer pemilik atau admin.
 *
 * Kontrol akses memakai `viewerId` dari sesi server, bukan kode order.
 * Mengembalikan null (bukan error) jika order bukan milik viewer agar tidak
 * membocorkan keberadaan order.
 */
export async function getOrderForViewer(input: {
  code: string;
  viewerId: string;
  isAdmin: boolean;
}) {
  const db = getDb();

  const [order] = await db
    .select({
      order: orders,
      trip: {
        id: trips.id,
        code: trips.code,
        title: trips.title,
        status: trips.status,
        etaMin: trips.etaMin,
        etaMax: trips.etaMax,
        orderCutoffAt: trips.orderCutoffAt,
        fxRate: trips.fxRate,
        fxCurrency: trips.fxCurrency,
      },
      location: {
        countryCode: locations.countryCode,
        countryName: locations.countryName,
        city: locations.city,
      },
    })
    .from(orders)
    .innerJoin(trips, eq(orders.tripId, trips.id))
    .innerJoin(locations, eq(trips.locationId, locations.id))
    .where(eq(orders.code, input.code))
    .limit(1);

  if (!order) {
    return null;
  }

  if (!input.isAdmin && order.order.userId !== input.viewerId) {
    return null;
  }

  const [items, paymentRows, events, requests, shipmentRow, refundRows] =
    await Promise.all([
      db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.order.id)),
      db
        .select()
        .from(payments)
        .where(eq(payments.orderId, order.order.id))
        .orderBy(desc(payments.createdAt)),
      db
        .select()
        .from(orderEvents)
        .where(eq(orderEvents.orderId, order.order.id))
        .orderBy(desc(orderEvents.createdAt)),
      db
        .select()
        .from(orderRequests)
        .where(eq(orderRequests.orderId, order.order.id))
        .orderBy(desc(orderRequests.createdAt)),
      db
        .select()
        .from(shipments)
        .where(eq(shipments.orderId, order.order.id))
        .limit(1),
      db
        .select()
        .from(refunds)
        .where(eq(refunds.orderId, order.order.id))
        .orderBy(desc(refunds.createdAt)),
    ]);

  const paymentIds = paymentRows.map((payment) => payment.id);
  const requestIds = requests.map((request) => request.id);

  const [receiptRows, evidenceRows] = await Promise.all([
    paymentIds.length
      ? db.select().from(receipts).where(inArray(receipts.paymentId, paymentIds))
      : Promise.resolve([]),
    requestIds.length
      ? db
          .select()
          .from(requestEvidence)
          .where(inArray(requestEvidence.requestId, requestIds))
      : Promise.resolve([]),
  ]);

  const receiptsByPayment = new Map(
    receiptRows.map((receipt) => [receipt.paymentId, receipt]),
  );
  const evidenceByRequest = new Map<string, typeof evidenceRows>();

  for (const evidence of evidenceRows) {
    const list = evidenceByRequest.get(evidence.requestId) ?? [];
    list.push(evidence);
    evidenceByRequest.set(evidence.requestId, list);
  }

  return {
    ...order.order,
    trip: order.trip,
    location: order.location,
    items,
    payments: paymentRows.map((payment) => ({
      ...payment,
      receipt: receiptsByPayment.get(payment.id) ?? null,
    })),
    events,
    requests: requests.map((request) => ({
      ...request,
      evidence: evidenceByRequest.get(request.id) ?? [],
    })),
    shipment: shipmentRow[0] ?? null,
    refunds: refundRows,
  };
}
