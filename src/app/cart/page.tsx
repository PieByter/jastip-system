"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatForeign, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function CartPage() {
  const router = useRouter();
  const {
    cartLines,
    cartCount,
    cartSubtotal,
    cartFee,
    cartTotal,
    cartIssues,
    updateCartQty,
    removeFromCart,
    clearCart,
    user,
    openAuth,
    notify,
  } = useJastip();

  const checkout = () => {
    if (cartIssues.length > 0) {
      notify("Perbaiki item di keranjang dulu.", "Hapus atau sesuaikan item yang tidak tersedia.");
      return;
    }
    if (!user) {
      openAuth();
      return;
    }
    router.push("/checkout");
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted">Keranjang</p>
            <h1 className="mt-0.5 text-[24px] font-extrabold tracking-[-0.03em] text-ink">Keranjang Jastip</h1>
            <p className="mt-1 text-[11px] text-ink-faint">
              {cartCount} item · harga dan ketersediaan dihitung ulang saat checkout.
            </p>
          </div>
          <Link href="/" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-[10.5px] font-bold text-white">
            <ShoppingBag className="h-3.5 w-3.5" /> Lanjut Belanja <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {cartLines.length === 0 ? (
          <section className="mt-4 flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card px-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-ink">Keranjang masih kosong</h2>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-faint">
              Mulai dari etalase atau lihat trip yang sedang buka. Kuota bagasi terbatas dan dikunci saat checkout.
            </p>
            <Link href="/" className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
              Jelajahi Etalase
            </Link>
          </section>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)]">
            <div className="space-y-3">
              {cartIssues.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" /> Keranjang perlu diperbarui
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[9px] leading-relaxed text-amber-900/80">
                    {cartIssues.map((issue) => (
                      <li key={issue.key}>• {issue.itemName}: {issue.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {cartLines.map(({ line, item, variantLabel, lineTotal }) => {
                const issue = cartIssues.some((entry) => entry.itemName.includes(item.name));
                return (
                  <article
                    key={`${item.id}-${line.variantId}`}
                    className={`rounded-2xl border bg-card p-3.5 shadow-card ${issue ? "border-amber-300" : "border-line"}`}
                  >
                    <div className="flex gap-3">
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-low">
                        <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link href={`/items/${item.slug}`} className="line-clamp-2 text-[12px] font-extrabold text-ink hover:text-brand">
                              {item.name}
                            </Link>
                            <p className="mt-0.5 text-[9px] text-ink-faint">
                              {item.flag} {item.city} · {variantLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id, line.variantId)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                          <div className="flex items-center rounded-lg border border-line">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, line.variantId, line.qty - 1)}
                              className="flex h-8 w-8 items-center justify-center text-ink-faint hover:text-ink"
                              aria-label="Kurangi"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="tnum w-8 text-center text-xs font-bold">{line.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, line.variantId, Math.min(line.qty + 1, Math.max(0, item.quota - item.sold)))}
                              className="flex h-8 w-8 items-center justify-center text-ink-faint hover:text-ink"
                              aria-label="Tambah"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="tnum text-[13px] font-extrabold text-ink">{formatIDR(lineTotal)}</p>
                            <p className="tnum text-[8.5px] text-ink-muted">
                              {formatIDR(item.priceIdr)} / pcs · {formatForeign(item.priceForeign, item.currency)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Kosongkan seluruh keranjang?")) clearCart();
                  }}
                  className="text-[9px] font-semibold text-ink-muted hover:text-rose-600"
                >
                  Kosongkan keranjang
                </button>
                <Link href="/" className="text-[9px] font-semibold text-brand">
                  Tambah barang lain
                </Link>
              </div>
            </div>

            <aside className="lg:sticky lg:top-[92px] lg:self-start">
              <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <h2 className="text-[12px] font-extrabold text-ink">Ringkasan Keranjang</h2>
                <div className="mt-3 space-y-1.5 text-[10.5px]">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal barang</span>
                    <span className="tnum font-semibold text-ink">{formatIDR(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>Handling fee jastip</span>
                    <span className="tnum font-semibold text-ink">{formatIDR(cartFee)}</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-ink-faint">
                    <span>Kode unik 3 digit</span>
                    <span>dihitung saat order dibuat</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-ink-faint">
                    <span>Ongkir domestik</span>
                    <span>dihitung setelah tiba</span>
                  </div>
                  <div className="flex items-end justify-between border-t border-dashed border-line pt-2.5">
                    <span className="text-[11px] font-bold text-ink">Total estimasi</span>
                    <span className="tnum text-lg font-extrabold text-brand">{formatIDR(cartTotal)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={checkout}
                  disabled={cartIssues.length > 0}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-[11.5px] font-bold text-white transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cartIssues.length > 0 ? "Perbaiki Item Dulu" : user ? "Lanjut ke Checkout" : "Masuk untuk Checkout"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <p className="mt-2 flex items-start gap-1.5 text-[8.5px] leading-relaxed text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand" /> Dana ditahan di escrow sampai barang
                  lolos sortir Jakarta.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
