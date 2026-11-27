"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, ShoppingBag, Store } from "lucide-react";
import type { Item, Trip } from "@/lib/types";
import { formatForeign, formatIDR, formatDateRange } from "@/lib/format";
import { QuotaBar, cn } from "./ui";
import { useJastip } from "@/lib/store";

export function ItemCard({ item, trip }: { item: Item; trip?: Trip }) {
  const { addToCart, notify } = useJastip();
  const remaining = Math.max(0, item.quota - item.sold);
  const soldOut = remaining === 0;

  const handleAdd = () => {
    if (soldOut) {
      notify("Slot item ini sudah penuh.", "Buka detail untuk masuk waiting list trip berikutnya.");
      return;
    }
    const result = addToCart(item.id, item.variants[0]?.id, 1);
    if (!result.ok && result.message && result.message !== "Masuk dulu untuk menambahkan ke keranjang.") {
      notify(result.message);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-float">
      <div className="relative aspect-[4/3.6] overflow-hidden bg-surface-low sm:aspect-[4/3.4]">
        <Link href={`/items/${item.slug}`} className="absolute inset-0" aria-label={`Lihat detail ${item.name}`}>
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(min-width: 1280px) 400px, (min-width: 640px) 45vw, 100vw"
            className={cn(
              "object-cover transition duration-500 group-hover:scale-[1.04]",
              soldOut && "grayscale-[60%]",
            )}
          />
          <span className="absolute inset-0 bg-gradient-to-t from-slate-900/25 via-transparent to-transparent opacity-60" />
        </Link>
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/60 bg-card/92 px-2.5 py-1 text-[9.5px] font-bold text-ink shadow-sm backdrop-blur">
            <span>{item.flag}</span> {item.city}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.06em] shadow-sm",
              soldOut
                ? "bg-rose-600 text-white"
                : remaining <= 3
                  ? "bg-amber-500 text-white"
                  : "bg-brand text-white",
            )}
          >
            {soldOut ? "Slot habis" : item.badge ?? "Pre-order"}
          </span>
        </div>
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/70 px-2 py-1 text-[9px] font-medium text-white backdrop-blur">
            <Store className="h-2.5 w-2.5" /> {item.store}
          </span>
          <span className="rounded-full bg-card/90 px-2 py-1 text-[9px] font-bold text-ink-soft backdrop-blur">
            SKU {item.id.replace("itm-", "TGO-").toUpperCase().slice(0, 10)}
          </span>
        </div>
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/35 backdrop-blur-[1px]">
            <span className="rounded-full bg-card px-4 py-2 text-[10px] font-black uppercase tracking-wider text-ink shadow-md">
              Slot habis
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/items/${item.slug}`} className="group/title">
          <h3 className="line-clamp-2 text-[13px] font-extrabold leading-snug text-ink transition group-hover/title:text-brand">
            {item.name}
          </h3>
        </Link>
        <p className="mt-1 text-[10px] text-ink-faint">
          {item.brand} · {item.category}
        </p>

        <div className="mt-3">
          <QuotaBar sold={item.sold} quota={item.quota} compact />
        </div>

        <div className="mt-3 flex items-end justify-between border-t border-dashed border-line pt-3">
          <div>
            <p className="tnum text-[17px] font-extrabold leading-none tracking-tight text-ink">{formatIDR(item.priceIdr)}</p>
            <p className="tnum mt-1 text-[9.5px] text-ink-muted">
              Harga barang · {formatForeign(item.priceForeign, item.currency)} · + fee {item.feePct}% di checkout
            </p>
          </div>
          <span className="mb-0.5 inline-flex items-center gap-1 text-[9px] font-medium text-ink-faint">
            <Clock3 className="h-3 w-3 text-brand" />
            {trip ? formatDateRange(trip.etaMin, trip.etaMax) : "ETA"}
          </span>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            className={cn(
              "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold transition active:scale-[0.99]",
              soldOut
                ? "cursor-not-allowed bg-surface-mid text-ink-muted"
                : "bg-brand text-white shadow-sm hover:bg-brand-deep",
            )}
          >
            {soldOut ? (
              <>Masuk Waiting List</>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" /> Keranjang (Pre-Order)
              </>
            )}
          </button>
          <Link
            href={`/items/${item.slug}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink-faint transition hover:border-brand/40 hover:text-brand"
            aria-label="Detail barang"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
