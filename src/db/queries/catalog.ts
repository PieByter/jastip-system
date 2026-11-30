import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  ilike,
  isNull,
  or,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  itemImages,
  itemVariants,
  items,
  locations,
  trips,
} from "@/db/schema";

export type StorefrontFilters = {
  countryCode?: string;
  city?: string;
  category?: string;
  tripId?: string;
  q?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  limit?: number;
  offset?: number;
};

/**
 * Query etalase publik. Hanya item aktif dari trip `open` yang tampil.
 * Filter kota bergantung pada negara (facet).
 */
export async function listStorefrontItems(filters: StorefrontFilters = {}) {
  const db = getDb();
  const conditions: SQL[] = [
    eq(items.isActive, true),
    isNull(items.deletedAt),
    eq(trips.status, "open"),
  ];

  if (filters.countryCode) {
    conditions.push(eq(locations.countryCode, filters.countryCode));
  }

  if (filters.city) {
    conditions.push(eq(locations.city, filters.city));
  }

  if (filters.category) {
    conditions.push(eq(items.category, filters.category));
  }

  if (filters.tripId) {
    conditions.push(eq(items.tripId, filters.tripId));
  }

  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    const search = or(ilike(items.name, term), ilike(items.brand, term));
    if (search) conditions.push(search);
  }

  const orderBy =
    filters.sort === "price_asc"
      ? asc(items.priceIdr)
      : filters.sort === "price_desc"
        ? desc(items.priceIdr)
        : desc(items.createdAt);

  const limit = Math.min(Math.max(filters.limit ?? 24, 1), 100);
  const offset = Math.max(filters.offset ?? 0, 0);

  return db
    .select({
      id: items.id,
      slug: items.slug,
      name: items.name,
      brand: items.brand,
      description: items.description,
      category: items.category,
      store: items.store,
      currency: items.currency,
      priceForeign: items.priceForeign,
      priceIdr: items.priceIdr,
      quota: items.quota,
      reservedQty: items.reservedQty,
      weightKg: items.weightKg,
      badge: items.badge,
      image: itemImages.storagePath,
      tripId: trips.id,
      tripCode: trips.code,
      tripTitle: trips.title,
      tripStatus: trips.status,
      etaMin: trips.etaMin,
      etaMax: trips.etaMax,
      orderCutoffAt: trips.orderCutoffAt,
      countryCode: locations.countryCode,
      countryName: locations.countryName,
      city: locations.city,
    })
    .from(items)
    .innerJoin(trips, eq(items.tripId, trips.id))
    .innerJoin(locations, eq(items.locationId, locations.id))
    .leftJoin(
      itemImages,
      and(eq(itemImages.itemId, items.id), eq(itemImages.position, 0)),
    )
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset);
}

export async function getItemBySlug(slug: string) {
  const db = getDb();

  const [item] = await db
    .select({
      id: items.id,
      slug: items.slug,
      name: items.name,
      brand: items.brand,
      description: items.description,
      category: items.category,
      store: items.store,
      currency: items.currency,
      priceForeign: items.priceForeign,
      priceIdr: items.priceIdr,
      feeType: items.feeType,
      feeValue: items.feeValue,
      quota: items.quota,
      reservedQty: items.reservedQty,
      weightKg: items.weightKg,
      badge: items.badge,
      isActive: items.isActive,
      deletedAt: items.deletedAt,
      tripId: trips.id,
      tripCode: trips.code,
      tripTitle: trips.title,
      tripStatus: trips.status,
      etaMin: trips.etaMin,
      etaMax: trips.etaMax,
      orderCutoffAt: trips.orderCutoffAt,
      fxRate: trips.fxRate,
      fxCurrency: trips.fxCurrency,
      countryCode: locations.countryCode,
      countryName: locations.countryName,
      city: locations.city,
    })
    .from(items)
    .innerJoin(trips, eq(items.tripId, trips.id))
    .innerJoin(locations, eq(items.locationId, locations.id))
    .where(eq(items.slug, slug))
    .limit(1);

  if (!item) {
    return null;
  }

  const [variants, images] = await Promise.all([
    db
      .select()
      .from(itemVariants)
      .where(eq(itemVariants.itemId, item.id))
      .orderBy(asc(itemVariants.position)),
    db
      .select()
      .from(itemImages)
      .where(eq(itemImages.itemId, item.id))
      .orderBy(asc(itemImages.position)),
  ]);

  return { ...item, variants, images };
}

export async function listActiveTrips() {
  const db = getDb();

  return db
    .select({
      id: trips.id,
      code: trips.code,
      title: trips.title,
      batch: trips.batch,
      status: trips.status,
      orderCutoffAt: trips.orderCutoffAt,
      departAt: trips.departAt,
      etaMin: trips.etaMin,
      etaMax: trips.etaMax,
      fxRate: trips.fxRate,
      fxCurrency: trips.fxCurrency,
      capacityKg: trips.capacityKg,
      usedKg: trips.usedKg,
      heroCopy: trips.heroCopy,
      isFeatured: trips.isFeatured,
      countryCode: locations.countryCode,
      countryName: locations.countryName,
      city: locations.city,
    })
    .from(trips)
    .innerJoin(locations, eq(trips.locationId, locations.id))
    .where(eq(trips.status, "open"))
    .orderBy(asc(trips.orderCutoffAt));
}

export async function getTripById(id: string) {
  const db = getDb();

  const [trip] = await db
    .select({
      id: trips.id,
      code: trips.code,
      title: trips.title,
      batch: trips.batch,
      status: trips.status,
      orderCutoffAt: trips.orderCutoffAt,
      departAt: trips.departAt,
      etaMin: trips.etaMin,
      etaMax: trips.etaMax,
      fxRate: trips.fxRate,
      fxCurrency: trips.fxCurrency,
      capacityKg: trips.capacityKg,
      usedKg: trips.usedKg,
      heroCopy: trips.heroCopy,
      isFeatured: trips.isFeatured,
      countryCode: locations.countryCode,
      countryName: locations.countryName,
      city: locations.city,
    })
    .from(trips)
    .innerJoin(locations, eq(trips.locationId, locations.id))
    .where(eq(trips.id, id))
    .limit(1);

  return trip ?? null;
}
