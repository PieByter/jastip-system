"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatIDR, formatForeign } from "@/lib/format";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartLines,
    cartCount,
    cartSubtotal,
    cartFee,
    cartTotal,
    cartIssues,
    updateCartQty,
    removeFromCart,
    user,
    openAuth: openAuthAction,
  } = useJastip();
  const router = useRouter();

  useEffect(() => {
    if (!cartOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [cartOpen]);

  if (!cartOpen) return null;

  const handleCheckout = () => {
    if (cartIssues.length > 0) return;
    setCartOpen(false);
    if (!user) {
      openAuthAction();
      return;
    }
    router.push("/checkout");
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <button
        type="button"
        aria-label="Tutup keranjang"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="animate-slide-in-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-card shadow-modal">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
              <ShoppingBag className="h-4.5 w-4.5 text-brand" /> Keranjang Jastip
            </h2>
            <p className="mt-0.5 text-[11px] text-ink-faint">
              {cartCount} item · harga dihitung ulang saat checkout
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-mid text-ink-faint transition hover:bg-surface-high hover:text-ink"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cartLines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-ink">Keranjang masih kosong</h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-faint">
              Pilih barang pre-order dari trip yang sedang buka. Kuota bagasi terbatas dan terkunci saat checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                router.push("/#katalog");
              }}
              className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white"
            >
              Lihat Katalog
            </button>
          </div>
        ) : (
          <>
            {cartIssues.length > 0 && (
              <div className="mx-4 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" /> Keranjang perlu diperbarui
                </p>
                <ul className="mt-1 space-y-0.5 text-[8.5px] leading-relaxed text-amber-900/80">
                  {cartIssues.map((issue) => (
                    <li key={issue.key}>• {issue.itemName}: {issue.message}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {cartLines.map(({ line, item, variantLabel, lineTotal }) => (
                <div key={`${item.id}-${line.variantId}`} className="rounded-xl border border-line bg-card p-3">
                  <div className="flex gap-3">
                    <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg bg-surface-low">
                      <Image src={item.image} alt={item.name} fill sizes="68px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-[12px] font-bold leading-snug text-ink">{item.name}</p>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id, line.variantId)}
                          className="shrink-0 rounded p-1 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[10px] text-ink-faint">
                        {item.flag} {item.city} · {variantLabel}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-line">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, line.variantId, line.qty - 1)}
                            className="flex h-7 w-7 items-center justify-center text-ink-faint transition hover:text-ink"
                            aria-label="Kurangi"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="tnum w-7 text-center text-xs font-bold">{line.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, line.variantId, Math.min(line.qty + 1, item.quota - item.sold))}
                            className="flex h-7 w-7 items-center justify-center text-ink-faint transition hover:text-ink"
                            aria-label="Tambah"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="tnum text-[12px] font-extrabold text-ink">{formatIDR(lineTotal)}</p>
                          <p className="tnum text-[9px] text-ink-muted">{formatForeign(item.priceForeign, item.currency)} / pcs</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-line bg-surface-low/70 px-5 py-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-ink-soft">
                  <span>Subtotal barang</span>
                  <span className="tnum font-semibold text-ink">{formatIDR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <span>Handling fee jastip ({10}%)</span>
                  <span className="tnum font-semibold text-ink">{formatIDR(cartFee)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-ink-faint">
                  <span>Kode unik 3 digit</span>
                  <span>dihitung saat order dibuat</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-line-strong pt-2.5">
                  <span className="text-xs font-bold text-ink">Total estimasi</span>
                  <span className="tnum text-lg font-extrabold text-brand">{formatIDR(cartTotal)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={cartIssues.length > 0}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cartIssues.length > 0 ? "Perbaiki Item Dulu" : user ? "Lanjut ke Checkout" : "Masuk untuk Checkout"}{" "}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  router.push("/cart");
                }}
                className="mt-2 w-full text-center text-[10px] font-bold text-brand hover:underline"
              >
                Buka halaman keranjang
              </button>
              <p className="mt-2 text-center text-[10px] text-ink-muted">
                Ongkir domestik dihitung setelah barang tiba di Jakarta.
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
