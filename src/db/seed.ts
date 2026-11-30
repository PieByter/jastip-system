/**
 * Seed katalog demo dari `src/lib/data.ts` ke Postgres.
 *
 * Jalankan: npm run db:seed
 * Aman dijalankan berulang (upsert by code/slug/key).
 *
 * Catatan: script ini hanya men-seed katalog + settings. User demo dibuat
 * lewat Supabase Auth (`npm run db:admin` untuk admin pertama).
 */
import { existsSync } from "node:fs";
import { and, eq, isNull } from "drizzle-orm";
import { closeDb, getDb } from "./client";
import {
  itemImages,
  itemVariants,
  items,
  locations,
  settings,
  trips,
} from "./schema";
import { ITEMS, SETTINGS, TRIPS } from "../lib/data";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

async function ensureLocation(input: {
  countryName: string;
  countryCode: string;
  city?: string;
}) {
  const db = getDb();
  const city = input.city?.trim() || null;

  const [existing] = await db
    .select({ id: locations.id })
    .from(locations)
    .where(
      and(
        eq(locations.countryCode, input.countryCode),
        city ? eq(locations.city, city) : isNull(locations.city),
      ),
    )
    .limit(1);

  if (existing) {
    return existing.id;
  }

  const [created] = await db
    .insert(locations)
    .values({
      countryCode: input.countryCode,
      countryName: input.countryName,
      city,
    })
    .returning({ id: locations.id });

  if (!created) {
    throw new Error(`Gagal membuat lokasi ${input.countryCode}/${city}.`);
  }

  return created.id;
}

async function seedSettings() {
  const db = getDb();
  const values: Array<{ key: string; value: unknown }> = [
    { key: "default_fee_pct", value: SETTINGS.defaultFeePct },
    { key: "cancellation_fee_pct", value: SETTINGS.cancellationFeePct },
    {
      key: "cancellation_threshold_idr",
      value: SETTINGS.cancellationThresholdIdr,
    },
    { key: "claim_window_hours", value: SETTINGS.claimWindowHours },
    { key: "payment_expiry_hours", value: SETTINGS.paymentExpiryHours },
    {
      key: "shipping_payment_deadline_hours",
      value: SETTINGS.shippingPaymentDeadlineHours,
    },
  ];

  for (const entry of values) {
    await db
      .insert(settings)
      .values(entry)
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: entry.value, updatedAt: new Date() },
      });
  }

  return values.length;
}

async function seedCatalog() {
  const db = getDb();
  const locationByCountryCity = new Map<string, string>();
  const tripIdByDemoId = new Map<string, string>();

  for (const trip of TRIPS) {
    const locationKey = `${trip.countryCode}:${trip.city}`;
    let locationId = locationByCountryCity.get(locationKey);

    if (!locationId) {
      locationId = await ensureLocation({
        countryName: trip.country,
        countryCode: trip.countryCode,
        city: trip.city,
      });
      locationByCountryCity.set(locationKey, locationId);
    }

    const [row] = await db
      .insert(trips)
      .values({
        code: trip.code,
        title: trip.title,
        batch: trip.batch,
        locationId,
        status: trip.status,
        orderCutoffAt: new Date(trip.orderCutoffAt),
        departAt: new Date(trip.departAt),
        etaMin: new Date(trip.etaMin),
        etaMax: new Date(trip.etaMax),
        fxRate: trip.fxRate,
        fxCurrency: trip.fxCurrency,
        capacityKg: trip.capacityKg,
        usedKg: trip.usedKg,
        heroCopy: trip.heroCopy,
        isFeatured: trip.isFeatured,
      })
      .onConflictDoUpdate({
        target: trips.code,
        set: {
          title: trip.title,
          batch: trip.batch,
          locationId,
          status: trip.status,
          orderCutoffAt: new Date(trip.orderCutoffAt),
          departAt: new Date(trip.departAt),
          etaMin: new Date(trip.etaMin),
          etaMax: new Date(trip.etaMax),
          fxRate: trip.fxRate,
          fxCurrency: trip.fxCurrency,
          capacityKg: trip.capacityKg,
          usedKg: trip.usedKg,
          heroCopy: trip.heroCopy,
          isFeatured: trip.isFeatured,
          updatedAt: new Date(),
        },
      })
      .returning({ id: trips.id });

    if (!row) {
      throw new Error(`Gagal seed trip ${trip.code}.`);
    }

    tripIdByDemoId.set(trip.id, row.id);
  }

  let variantCount = 0;
  let imageCount = 0;

  for (const item of ITEMS) {
    const tripId = tripIdByDemoId.get(item.tripId);

    if (!tripId) {
      throw new Error(`Trip untuk item ${item.slug} tidak ditemukan.`);
    }

    const locationKey = `${item.countryCode}:${item.city}`;
    let locationId = locationByCountryCity.get(locationKey);

    if (!locationId) {
      locationId = await ensureLocation({
        countryName: item.country,
        countryCode: item.countryCode,
        city: item.city,
      });
      locationByCountryCity.set(locationKey, locationId);
    }

    const [row] = await db
      .insert(items)
      .values({
        slug: item.slug,
        tripId,
        locationId,
        availabilityType: "preorder",
        name: item.name,
        brand: item.brand,
        description: item.description,
        category: item.category,
        store: item.store,
        currency: item.currency,
        priceForeign: item.priceForeign,
        priceIdr: item.priceIdr,
        feeType: "percentage",
        feeValue: item.feePct,
        quota: item.quota,
        reservedQty: item.sold,
        weightKg: item.weightKg,
        badge: item.badge,
        isActive: item.isActive,
        updatedAt: new Date(item.updatedAt),
      })
      .onConflictDoUpdate({
        target: items.slug,
        set: {
          tripId,
          locationId,
          name: item.name,
          brand: item.brand,
          description: item.description,
          category: item.category,
          store: item.store,
          currency: item.currency,
          priceForeign: item.priceForeign,
          priceIdr: item.priceIdr,
          feeType: "percentage",
          feeValue: item.feePct,
          quota: item.quota,
          reservedQty: item.sold,
          weightKg: item.weightKg,
          badge: item.badge,
          isActive: item.isActive,
          deletedAt: null,
          updatedAt: new Date(),
        },
      })
      .returning({ id: items.id });

    if (!row) {
      throw new Error(`Gagal seed item ${item.slug}.`);
    }

    // Seed ulang varian & gambar agar konsisten dengan data.ts.
    await db.delete(itemVariants).where(eq(itemVariants.itemId, row.id));
    await db.delete(itemImages).where(eq(itemImages.itemId, row.id));

    if (item.variants.length) {
      await db.insert(itemVariants).values(
        item.variants.map((variant, index) => ({
          itemId: row.id,
          label: variant.label,
          priceIdrOverride: variant.priceIdrOverride,
          quota: variant.quota,
          reservedQty: variant.sold ?? 0,
          position: index,
          isActive: true,
        })),
      );
      variantCount += item.variants.length;
    }

    const images = (item.images?.length ? item.images : [item.image]).filter(
      Boolean,
    );

    if (images.length) {
      await db.insert(itemImages).values(
        images.map((storagePath, index) => ({
          itemId: row.id,
          storagePath,
          alt: item.name,
          position: index,
        })),
      );
      imageCount += images.length;
    }
  }

  return {
    trips: TRIPS.length,
    items: ITEMS.length,
    variants: variantCount,
    images: imageCount,
  };
}

async function main() {
  console.log("Seed TitipGo dimulai...");

  const settingCount = await seedSettings();
  const catalog = await seedCatalog();

  console.log(
    `Selesai: ${settingCount} settings, ${catalog.trips} trip, ${catalog.items} item, ${catalog.variants} varian, ${catalog.images} gambar.`,
  );
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
