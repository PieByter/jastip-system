"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import {
  cartItems,
  itemImages,
  itemVariants,
  items,
  locations,
  orderEvents,
  orderItems,
  orders,
  payments,
  settings,
  shipments,
  trips,
} from "@/db/schema";
import { AuthError, requireUser } from "@/lib/auth";
import {
  computeOrderTotals,
  flagFromCountryCode,
  generateOrderCode,
  generateUniqueCode,
  resolveUnitPrice,
  totalWeightKg,
  type FeeRule,
} from "@/lib/pricing";
import { checkoutSchema } from "@/lib/validation/checkout";

const TNC_VERSION = "v1.0 · 2026-11-30";

class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

function readNumber(
  rows: Array<{ key: string; value: unknown }>,
  key: string,
  fallback: number,
): number {
  const raw = rows.find((row) => row.key === key)?.value;
  const value = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Membuat order dari cart server-side.
 *
 * Alur:
 * 1. Baca cart + validasi item/trip/varian.
 * 2. Reservasi kuota item & varian secara atomik (UPDATE ... WHERE).
 * 3. Cek kapasitas bagasi trip.
 * 4. Buat satu order per trip + order_items + payment pending + event.
 * 5. Kosongkan cart.
 *
 * Jika salah satu langkah gagal, seluruh transaksi rollback.
 */
export async function createOrdersFromCart(
  input: unknown,
): Promise<
  { ok: true; orderCodes: string[] } | { ok: false; error: string }
> {
  const parsed = checkoutSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid.",
    };
  }

  try {
    const profile = await requireUser();
    const db = getDb();

    const orderCodes = await db.transaction(async (tx) => {
      // Kunci baris cart agar tidak berubah di tengah checkout.
      await tx
        .select({ id: cartItems.id })
        .from(cartItems)
        .where(eq(cartItems.userId, profile.id))
        .for("update");

      const rows = await tx
        .select({
          cartId: cartItems.id,
          qty: cartItems.qty,
          variantId: cartItems.variantId,
          itemId: items.id,
          itemName: items.name,
          itemBrand: items.brand,
          itemStore: items.store,
          itemCurrency: items.currency,
          itemPriceForeign: items.priceForeign,
          itemPriceIdr: items.priceIdr,
          itemFeeType: items.feeType,
          itemFeeValue: items.feeValue,
          itemQuota: items.quota,
          itemReservedQty: items.reservedQty,
          itemWeightKg: items.weightKg,
          itemActive: items.isActive,
          itemDeletedAt: items.deletedAt,
          itemImage: itemImages.storagePath,
          variantLabel: itemVariants.label,
          variantPriceForeign: itemVariants.priceForeignOverride,
          variantPriceIdr: itemVariants.priceIdrOverride,
          variantQuota: itemVariants.quota,
          variantReservedQty: itemVariants.reservedQty,
          variantActive: itemVariants.isActive,
          tripId: trips.id,
          tripCode: trips.code,
          tripTitle: trips.title,
          tripStatus: trips.status,
          tripCutoffAt: trips.orderCutoffAt,
          tripFxRate: trips.fxRate,
          tripCapacityKg: trips.capacityKg,
          countryName: locations.countryName,
          countryCode: locations.countryCode,
        })
        .from(cartItems)
        .innerJoin(items, eq(cartItems.itemId, items.id))
        .innerJoin(trips, eq(items.tripId, trips.id))
        .innerJoin(locations, eq(items.locationId, locations.id))
        .leftJoin(
          itemVariants,
          and(
            eq(cartItems.variantId, itemVariants.id),
            eq(itemVariants.itemId, items.id),
          ),
        )
        .leftJoin(
          itemImages,
          and(eq(itemImages.itemId, items.id), eq(itemImages.position, 0)),
        )
        .where(eq(cartItems.userId, profile.id));

      if (rows.length === 0) {
        throw new CheckoutError("Keranjang kosong.");
      }

      const now = new Date();

      for (const row of rows) {
        if (!row.itemActive || row.itemDeletedAt) {
          throw new CheckoutError(`"${row.itemName}" sudah tidak aktif.`);
        }

        if (row.tripStatus !== "open") {
          throw new CheckoutError(
            `Trip "${row.tripTitle}" sudah tidak menerima order.`,
          );
        }

        if (row.tripCutoffAt.getTime() <= now.getTime()) {
          throw new CheckoutError(
            `Batas order trip "${row.tripTitle}" sudah lewat.`,
          );
        }

        if (row.variantId && !row.variantLabel) {
          throw new CheckoutError(
            `Varian untuk "${row.itemName}" tidak ditemukan.`,
          );
        }

        if (row.variantId && row.variantActive === false) {
          throw new CheckoutError(
            `Varian "${row.variantLabel}" untuk "${row.itemName}" sudah tidak aktif.`,
          );
        }

        if (
          row.variantQuota != null &&
          (row.variantReservedQty ?? 0) + row.qty > row.variantQuota
        ) {
          throw new CheckoutError(
            `Kuota varian "${row.variantLabel}" untuk "${row.itemName}" tidak cukup.`,
          );
        }

        if (
          row.itemQuota != null &&
          row.itemReservedQty + row.qty > row.itemQuota
        ) {
          throw new CheckoutError(
            `Kuota "${row.itemName}" tidak cukup. Sisa ${Math.max(
              0,
              row.itemQuota - row.itemReservedQty,
            )} pcs.`,
          );
        }
      }

      const settingRows = await tx
        .select({ key: settings.key, value: settings.value })
        .from(settings)
        .where(
          inArray(settings.key, [
            "payment_expiry_hours",
            "default_fee_pct",
          ]),
        );

      const expiryHours = Math.max(
        1,
        readNumber(settingRows, "payment_expiry_hours", 24),
      );
      const defaultFeePct = Math.max(
        0,
        readNumber(settingRows, "default_fee_pct", 10),
      );

      // ---------------------------------------------------------------------
      // Reservasi kuota: agregasi per item/varian, lalu UPDATE atomik.
      // ---------------------------------------------------------------------
      const itemQty = new Map<string, number>();
      const itemName = new Map<string, string>();
      const variantQty = new Map<string, number>();
      const variantLabel = new Map<string, string>();

      for (const row of rows) {
        itemQty.set(row.itemId, (itemQty.get(row.itemId) ?? 0) + row.qty);
        itemName.set(row.itemId, row.itemName);

        if (row.variantId) {
          variantQty.set(
            row.variantId,
            (variantQty.get(row.variantId) ?? 0) + row.qty,
          );
          variantLabel.set(
            row.variantId,
            row.variantLabel ?? row.itemName,
          );
        }
      }

      for (const [itemId, qty] of [...itemQty.entries()].sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const reserved = await tx.execute(sql`
          update ${items}
          set reserved_qty = reserved_qty + ${qty}, updated_at = now()
          where ${items.id} = ${itemId}
            and ${items.isActive} = true
            and ${items.deletedAt} is null
            and (${items.quota} is null or ${items.quota} - ${items.reservedQty} >= ${qty})
          returning ${items.id}
        `);

        if (reserved.length === 0) {
          throw new CheckoutError(
            `Kuota "${itemName.get(itemId) ?? "item"}" baru saja habis. Perbarui keranjang.`,
          );
        }
      }

      for (const [variantId, qty] of [...variantQty.entries()].sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const reserved = await tx.execute(sql`
          update ${itemVariants}
          set reserved_qty = reserved_qty + ${qty}, updated_at = now()
          where ${itemVariants.id} = ${variantId}
            and ${itemVariants.isActive} = true
            and (${itemVariants.quota} is null or ${itemVariants.quota} - ${itemVariants.reservedQty} >= ${qty})
          returning ${itemVariants.id}
        `);

        if (reserved.length === 0) {
          throw new CheckoutError(
            `Kuota varian "${variantLabel.get(variantId) ?? "item"}" baru saja habis.`,
          );
        }
      }

      // ---------------------------------------------------------------------
      // Group per trip -> satu order per trip (PRD CO-1).
      // ---------------------------------------------------------------------
      const groups = new Map<string, typeof rows>();

      for (const row of rows) {
        const group = groups.get(row.tripId) ?? [];
        group.push(row);
        groups.set(row.tripId, group);
      }

      const codes: string[] = [];

      // Urutkan trip agar transaksi paralel mengunci baris dengan urutan sama
      // (menghindari deadlock).
      for (const [tripId, tripRows] of [...groups.entries()].sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const first = tripRows[0];
        if (!first) continue;

        const weight = totalWeightKg(
          tripRows.map((row) => ({
            weightKg: row.itemWeightKg,
            qty: row.qty,
          })),
        );

        const capacity = await tx.execute(sql`
          update ${trips}
          set used_kg = used_kg + ${weight}, updated_at = now()
          where ${trips.id} = ${tripId}
            and (${trips.capacityKg} <= 0 or ${trips.usedKg} + ${weight} <= ${trips.capacityKg})
          returning ${trips.id}
        `);

        if (capacity.length === 0) {
          throw new CheckoutError(
            `Kapasitas bagasi trip "${first.tripTitle}" tidak cukup untuk ${weight} kg.`,
          );
        }

        const lines = tripRows.map((row) => {
          const fee: FeeRule =
            row.itemFeeType && row.itemFeeValue != null
              ? { type: row.itemFeeType, value: row.itemFeeValue }
              : null;

          return {
            row,
            fee,
            unitPriceIdr: resolveUnitPrice(
              row.itemPriceIdr,
              row.variantPriceIdr,
            ),
          };
        });

        const uniqueCode = generateUniqueCode();
        const totals = computeOrderTotals({
          lines: lines.map((line) => ({
            unitPriceIdr: line.unitPriceIdr,
            qty: line.row.qty,
            fee: line.fee,
          })),
          defaultFeePct,
          uniqueCode,
        });

        const code = generateOrderCode(first.tripCode);
        const expiresAt = new Date(
          now.getTime() + expiryHours * 60 * 60 * 1000,
        );

        const [order] = await tx
          .insert(orders)
          .values({
            code,
            userId: profile.id,
            tripId,
            subtotal: totals.subtotal,
            feeTotal: totals.feeTotal,
            shippingCost: parsed.data.handover === "pickup" ? 0 : null,
            uniqueCode: totals.uniqueCode,
            total: totals.total,
            handoverMethod: parsed.data.handover,
            addressSnapshot: parsed.data.address,
            tncVersion: TNC_VERSION,
            expiresAt,
          })
          .returning({ id: orders.id, code: orders.code });

        if (!order) {
          throw new CheckoutError("Gagal membuat order.");
        }

        await tx.insert(orderItems).values(
          lines.map(({ row, unitPriceIdr }) => ({
            orderId: order.id,
            itemId: row.itemId,
            variantId: row.variantId,
            variantLabel: row.variantLabel,
            nameSnapshot: row.itemName,
            brandSnapshot: row.itemBrand,
            imageSnapshot: row.itemImage,
            storeSnapshot: row.itemStore,
            countrySnapshot: row.countryName,
            flagSnapshot: flagFromCountryCode(row.countryCode),
            currencySnapshot: row.itemCurrency,
            priceForeignSnapshot:
              row.variantPriceForeign ?? row.itemPriceForeign,
            fxRateSnapshot: row.tripFxRate,
            unitPriceIdr,
            qty: row.qty,
            weightKg: row.itemWeightKg,
          })),
        );

        await tx.insert(payments).values({
          orderId: order.id,
          type: "items",
          method: "transfer",
          amount: totals.total,
          status: "pending",
        });

        await tx.insert(shipments).values({
          orderId: order.id,
          method: parsed.data.handover,
          shippingCost: parsed.data.handover === "pickup" ? 0 : null,
        });

        await tx.insert(orderEvents).values({
          orderId: order.id,
          type: "created",
          toStatus: "PENDING_PAYMENT",
          title: "Order dibuat & kuota dikunci",
          description: `Kuota bagasi terkunci untuk ${tripRows.length} SKU, ${tripRows.reduce(
            (sum, row) => sum + row.qty,
            0,
          )} pcs.`,
          actorId: profile.id,
          meta: {
            tripCode: first.tripCode,
            expiresAt: expiresAt.toISOString(),
          },
        });

        codes.push(order.code);
      }

      await tx.delete(cartItems).where(eq(cartItems.userId, profile.id));

      return codes;
    });

    revalidatePath("/");
    revalidatePath("/cart");
    revalidatePath("/orders");

    return { ok: true, orderCodes };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false,
        error:
          error.code === "UNAUTHENTICATED"
            ? "Silakan login terlebih dahulu."
            : error.message,
      };
    }

    if (error instanceof CheckoutError) {
      return { ok: false, error: error.message };
    }

    console.error("[checkout] createOrdersFromCart gagal", error);
    return {
      ok: false,
      error: "Checkout gagal karena kendala teknis. Silakan coba lagi.",
    };
  }
}
