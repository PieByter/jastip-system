"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, LockKeyhole, ReceiptText, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatForeign, formatIDR } from "@/lib/format";

export function CartSummaryPanel({ highlightItemId }: { highlightItemId?: string }) {
  const { state, cartLines, cartCount, setCartOpen, addToCart, user } = useJastip();
  const router = useRouter();
  const item = state.items.find((entry) => entry.id === highlightItemId) ?? state.items[0];
  const trip = state.trips.find((entry) => entry.id === item?.tripId);
  const hasCart = cartLines.length > 0;

  if (!item) return null;

  const goCheckout = () => {
    if (hasCart) {
      if (!user) {
        setCartOpen(false);
        router.push("/checkout");
        return;
      }
      router.push("/checkout");
    } else {
      const result = addToCart(item.id, item.variants[0]?.id, 1);
      if (result.ok) router.push("/checkout");
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-line bg-surface-low/60 px-4 py-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink">
            <ReceiptText className="h-4 w-4 text-brand" /> Rincian Transparansi Biaya
          </h2>
          <p className="mt-0.5 text-[9.5px] text-ink-faint">
            {hasCart ? `${cartCount} item dalam keranjang` : "Contoh perhitungan untuk 1 item"}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-1 text-[8.5px] font-black uppercase tracking-wider text-brand">
          <ShieldCheck className="h-2.5 w-2.5" /> Transparan
        </span>
      </div>

      <div className="p-4">
        {hasCart ? (
          <div className="space-y-2.5">
            {cartLines.slice(0, 3).map(({ line, item: cartItem, variantLabel, lineTotal }) => (
              <div key={`${cartItem.id}-${line.variantId}`} className="flex items-center gap-2.5">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-low">
                  <Image src={cartItem.image} alt="" fill sizes="40px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10.5px] font-semibold text-ink">{cartItem.name}</p>
                  <p className="text-[9px] text-ink-muted">
                    {line.qty}× · {variantLabel}
                  </p>
                </div>
                <span className="tnum text-[10.5px] font-bold text-ink">{formatIDR(lineTotal)}</span>
              </div>
            ))}
            {cartLines.length > 3 && (
              <p className="text-[9.5px] font-medium text-ink-faint">+{cartLines.length - 3} item lainnya di keranjang</p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-low ring-1 ring-line">
                <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-[8.5px] font-bold uppercase tracking-wider text-brand">Produk pilihan</p>
                <p className="line-clamp-2 text-[11px] font-bold leading-snug text-ink">{item.name}</p>
                <p className="mt-0.5 text-[9px] text-ink-muted">
                  {item.flag} {item.city} · {item.store}
                </p>
              </div>
            </div>

            <div className="mt-3.5 space-y-2 border-t border-dashed border-line pt-3">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-ink-faint">Harga retail overseas</span>
                <span className="tnum font-semibold text-ink">{formatForeign(item.priceForeign, item.currency)}</span>
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-ink-faint">Kurs trip</span>
                <span className="tnum font-semibold text-ink">
                  {item.currency === "JPY" ? "¥1" : item.currency === "THB" ? "฿1" : "₩1"} = Rp{trip?.fxRate}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-ink-faint">Handling fee ({item.feePct}%)</span>
                <span className="tnum font-semibold text-ink">{formatIDR(Math.round((item.priceIdr * item.feePct) / 100))}</span>
              </div>
              <div className="flex items-center justify-between text-[10.5px] text-ink-faint">
                <span>Estimasi ongkir domestik</span>
                <span>Dihitung nanti</span>
              </div>
            </div>

            <div className="mt-3 flex items-end justify-between rounded-xl bg-teal-50/70 px-3 py-2.5 ring-1 ring-teal-100">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-brand/70">Total Pre-Order</p>
                <p className="tnum text-lg font-extrabold leading-tight text-brand">
                  {formatIDR(item.priceIdr + Math.round((item.priceIdr * item.feePct) / 100))}
                </p>
              </div>
              <span className="text-[8.5px] font-medium text-brand/70">per pcs · termasuk fee</span>
            </div>

            <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[9px] leading-relaxed text-amber-900/80">
              <LockKeyhole className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
              Barang ditahan hingga tracking berstatus DELIVERED. Dana escrow ditampung hingga barang lolos sortir.
            </div>
          </>
        )}

        <div className="mt-3 space-y-1.5 rounded-lg bg-surface-low px-3 py-2.5 text-[9px] leading-relaxed text-ink-faint">
          <p className="flex items-start gap-1.5">
            <BadgeCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Batas transfer 24 jam. Kode unik 3 digit
            mempermudah rekonsiliasi.
          </p>
          <p className="flex items-start gap-1.5">
            <BadgeCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Status &amp; receipt dapat dipantau real-time
            dari halaman tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={goCheckout}
          className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-[11.5px] font-bold text-white shadow-sm transition hover:bg-brand-deep active:scale-[0.99]"
        >
          {hasCart ? "Lanjutkan ke Keranjang & Checkout" : "Titip Barang Ini Sekarang"}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        {hasCart && (
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="mt-1.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-line text-[10.5px] font-semibold text-ink-soft transition hover:bg-surface-low"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Edit keranjang
          </button>
        )}
      </div>

      <div className="border-t border-line bg-gradient-to-br from-teal-50 to-white px-4 py-3">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-brand" /> 100% Toko Resmi &amp; Struk Asli
        </p>
        <p className="mt-1 text-[9.5px] leading-relaxed text-ink-faint">
          Semua barang dibelanjakan langsung oleh shopper TitipGo di official store. Struk difoto dan diunggah ke
          tracking order.
        </p>
        <Link href="/orders" className="mt-2 inline-flex items-center gap-1 text-[9.5px] font-bold text-brand">
          Lihat contoh tracking &amp; kuitansi <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
