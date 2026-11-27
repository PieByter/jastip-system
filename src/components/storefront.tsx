"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  ChevronDown,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatIDR } from "@/lib/format";
import { TripHero } from "./trip-hero";
import { ItemCard } from "./item-card";
import { CartSummaryPanel } from "./cart-summary";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { cn } from "./ui";

const SORTS = [
  { value: "newest", label: "Terbaru" },
  { value: "price-asc", label: "Harga terendah" },
  { value: "price-desc", label: "Harga tertinggi" },
  { value: "quota", label: "Kuota tersisa" },
];

export function Storefront() {
  const { state } = useJastip();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [country, setCountry] = useState(searchParams.get("country") ?? "");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [tripFilter, setTripFilter] = useState(searchParams.get("trip") ?? "all");
  const [onlyAvailable, setOnlyAvailable] = useState(searchParams.get("available") === "1");

  const activeTrips = state.trips.filter((trip) => trip.status === "open");
  const activeItems = state.items.filter(
    (item) => item.isActive && !item.deletedAt && activeTrips.some((trip) => trip.id === item.tripId),
  );

  const countries = Array.from(new Set(activeItems.map((item) => item.country)));
  const cities = Array.from(
    new Set(activeItems.filter((item) => !country || item.country === country).map((item) => item.city)),
  );
  const categories = Array.from(new Set(activeItems.map((item) => item.category)));

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    setQuery(q);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (country) params.set("country", country);
      if (city) params.set("city", city);
      if (category) params.set("category", category);
      if (sort !== "newest") params.set("sort", sort);
      if (tripFilter !== "all") params.set("trip", tripFilter);
      if (onlyAvailable) params.set("available", "1");
      const target = `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;
      router.replace(target, { scroll: false });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, country, city, category, sort, tripFilter, onlyAvailable]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activeItems.filter((item) => {
      const trip = state.trips.find((entry) => entry.id === item.tripId);
      if (tripFilter !== "all" && item.tripId !== tripFilter) return false;
      if (country && item.country !== country) return false;
      if (city && item.city !== city) return false;
      if (category && item.category !== category) return false;
      if (onlyAvailable && item.sold >= item.quota) return false;
      if (!q) return true;
      return [item.name, item.brand, item.store, item.category, item.city, item.country, trip?.title]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(q));
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.priceIdr - b.priceIdr;
        case "price-desc":
          return b.priceIdr - a.priceIdr;
        case "quota":
          return b.quota - b.sold - (a.quota - a.sold);
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });
  }, [activeItems, state.trips, query, country, city, category, onlyAvailable, sort, tripFilter]);

  const heroTrip =
    (tripFilter !== "all" ? state.trips.find((trip) => trip.id === tripFilter) : undefined) ??
    state.trips.find((trip) => trip.isFeatured) ??
    activeTrips[0];

  const selectTrip = (tripId: string) => {
    setTripFilter(tripId);
    setCountry("");
    setCity("");
    if (tripId !== "all") {
      const selected = state.trips.find((trip) => trip.id === tripId);
      if (selected) {
        document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const resetFilters = () => {
    setQuery("");
    setCountry("");
    setCity("");
    setCategory("");
    setSort("newest");
    setTripFilter("all");
    setOnlyAvailable(false);
  };

  const heroItemId =
    filtered[0]?.id ??
    activeItems.find((item) => item.id === "itm-fino")?.id ??
    activeItems[0]?.id;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-4 pb-2 pt-5 sm:px-6 lg:px-8">
        {heroTrip && (
          <TripHero
            trip={heroTrip}
            trips={activeTrips}
            activeTripId={tripFilter}
            onSelectTrip={selectTrip}
            onExplore={() => {
              selectTrip(heroTrip.id);
              document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />
        )}

        <section id="katalog" className="mt-6 scroll-mt-28">
          <div className="flex flex-col gap-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                document.getElementById("daftar-item")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="flex items-center gap-2 rounded-2xl border border-line bg-card p-1.5 shadow-card"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-low text-brand">
                <Search className="h-4.5 w-4.5" />
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama produk, brand, atau toko (mis. Rohto Melano, Gentle Woman, Shiseido)..."
                className="h-10 w-full bg-transparent text-[12.5px] outline-none placeholder:text-ink-muted"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="hidden shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold text-ink-faint hover:bg-surface-mid sm:block"
                >
                  Hapus
                </button>
              )}
              <kbd className="hidden shrink-0 rounded-lg bg-surface-mid px-2 py-1 text-[10px] font-semibold text-ink-faint md:block">
                ⌘K
              </kbd>
              <button
                type="submit"
                className="h-10 shrink-0 rounded-xl bg-brand px-5 text-[11.5px] font-bold text-white transition hover:bg-brand-deep"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-card px-3.5 py-3 shadow-card xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-0.5 hidden items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-ink-muted sm:flex">
                  <SlidersHorizontal className="h-3 w-3" /> Filter
                </span>
                <SelectPill
                  value={country}
                  onChange={(value) => {
                    setCountry(value);
                    setCity("");
                    setTripFilter("all");
                  }}
                  options={[{ value: "", label: "Semua Negara" }, ...countries.map((entry) => ({ value: entry, label: entry }))]}
                />
                <SelectPill
                  value={city}
                  onChange={(value) => {
                    setCity(value);
                    setTripFilter("all");
                  }}
                  options={[{ value: "", label: "Semua Kota" }, ...cities.map((entry) => ({ value: entry, label: entry }))]}
                />
                <SelectPill
                  value={category}
                  onChange={setCategory}
                  options={[{ value: "", label: "Semua Kategori" }, ...categories.map((entry) => ({ value: entry, label: entry }))]}
                />
                <SelectPill
                  value={sort}
                  onChange={setSort}
                  options={SORTS}
                  icon={<Filter className="h-3 w-3" />}
                />
                {(query || country || city || category || tripFilter !== "all" || onlyAvailable) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold text-ink-faint transition hover:bg-surface-mid hover:text-ink"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>
              <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface-low/50 px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(event) => setOnlyAvailable(event.target.checked)}
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                Hanya yang tersedia
              </label>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-5 lg:flex-row">
            <div id="daftar-item" className="min-w-0 flex-1 scroll-mt-28">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-extrabold tracking-tight text-ink">
                    Daftar Titipan Pre-Order
                    <span className="ml-1.5 text-[11px] font-medium text-ink-muted">({filtered.length} item)</span>
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-faint">
                    {tripFilter !== "all"
                      ? `Menampilkan item dari ${heroTrip?.title ?? "trip terpilih"}`
                      : "Semua trip aktif · kuota bagasi diperbarui berkala"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[8.5px] font-black uppercase tracking-wider text-brand">
                  <BadgeCheck className="h-3 w-3" /> Verified Outlets
                </span>
              </div>

              {filtered.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filtered.map((item) => (
                    <ItemCard key={item.id} item={item} trip={state.trips.find((trip) => trip.id === item.tripId)} />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card px-6 py-12 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-mid text-ink-faint">
                    <Search className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-ink">Tidak ada barang yang cocok</h3>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-faint">
                    Coba kata kunci lain, ubah filter negara/kota, atau reset filter untuk melihat semua titipan.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
                  </button>
                </div>
              )}

              <div className="mt-4 flex flex-col items-start justify-between gap-2 rounded-xl border border-line bg-card px-4 py-3 text-[10px] text-ink-faint sm:flex-row sm:items-center">
                <span className="inline-flex items-center gap-1.5">
                  <Store className="h-3.5 w-3.5 text-brand" /> Belanja langsung dari official store di Jepang,
                  Thailand, dan Korea.
                </span>
                <span>
                  Total estimasi katalog:{" "}
                  <strong className="tnum text-ink-soft">{formatIDR(filtered.reduce((sum, item) => sum + item.priceIdr, 0))}</strong>
                </span>
              </div>
            </div>

            <aside className="w-full shrink-0 lg:w-[318px]">
              <div className="lg:sticky lg:top-[92px]">
                <CartSummaryPanel highlightItemId={heroItemId} />
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-card p-3 shadow-card">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10.5px] font-bold text-ink">Tips hemat kurs</p>
                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-faint">
                      Kurs trip dikunci saat checkout. Gabungkan beberapa item dalam satu trip agar ongkir domestik
                      lebih efisien.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function SelectPill({
  value,
  onChange,
  options,
  icon,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  icon?: React.ReactNode;
}) {
  return (
    <label className="relative inline-flex items-center">
      {icon && <span className="pointer-events-none absolute left-2.5 text-ink-muted">{icon}</span>}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "cursor-pointer appearance-none rounded-lg border border-transparent bg-surface-mid/80 py-1.5 pr-7 text-[10.5px] font-semibold text-ink-soft outline-none transition hover:bg-surface-mid focus:border-brand/30",
          icon ? "pl-7" : "pl-2.5",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-ink-muted" />
    </label>
  );
}

export function StorefrontSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="h-[300px] animate-pulse rounded-3xl bg-surface-high/70" />
      <div className="mt-5 h-16 animate-pulse rounded-2xl bg-surface-high/70" />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-[390px] animate-pulse rounded-2xl bg-surface-high/70" />
        ))}
      </div>
    </div>
  );
}
