"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Download,
  LockKeyhole,
  MessageCircle,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDateTime, formatIDR } from "@/lib/format";
import { Logo } from "@/components/logo";
import { CopyButton } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Order } from "@/lib/types";

function qrCells(seed: string): boolean[][] {
  const size = 21;
  const cells = Array.from({ length: size }, () => Array.from({ length: size }, () => false));
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      cells[y][x] = (Math.abs(hash) & 3) !== 0 && (hash & 1) === 0;
    }
  }
  const finder = (originX: number, originY: number) => {
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) {
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[originY + y][originX + x] = edge || center;
      }
    }
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        if (x === -1 || x === 7 || y === -1 || y === 7) {
          if (originY + y >= 0 && originY + y < size && originX + x >= 0 && originX + x < size) {
            cells[originY + y][originX + x] = false;
          }
        }
      }
    }
  };
  finder(0, 0);
  finder(14, 0);
  finder(0, 14);
  return cells;
}

function QrMark({ seed }: { seed: string }) {
  const cells = useMemo(() => qrCells(seed), [seed]);
  return (
    <svg viewBox="0 0 21 21" className="h-24 w-24" role="img" aria-label="QR verifikasi kuitansi">
      <rect width="21" height="21" fill="white" />
      {cells.flatMap((row, y) =>
        row.map((filled, x) =>
          filled ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0f172a" /> : null,
        ),
      )}
    </svg>
  );
}

export default function ReceiptPage() {
  const params = useParams<{ code: string }>();
  const { state, user, hydrated } = useJastip();
  const order: Order | undefined = state.orders.find((entry) => entry.code === params.code);
  const trip = order ? state.trips.find((entry) => entry.id === order.tripId) : undefined;
  const receipt = order?.receipt;
  const isOwner = Boolean(user && order && (order.userId === user.id || user.role === "admin"));

  if (!hydrated) {
    return <div className="mx-auto mt-20 h-64 max-w-2xl animate-pulse rounded-2xl bg-surface-high/70" />;
  }

  if (!order || !receipt || !trip || !isOwner) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-mid text-ink-faint">
          <LockKeyhole className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-ink">
          {!user ? "Masuk untuk membuka kuitansi" : "Kuitansi tidak dapat diakses"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-faint">
          {order && !receipt
            ? "Kuitansi baru diterbitkan setelah admin mengonfirmasi pembayaran order ini."
            : "Pastikan akun yang masuk adalah pemilik order. Kode order tidak menjadi kunci akses."}
        </p>
        <Link href={order ? `/orders/${order.code}` : "/orders"} className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
          {order ? "Kembali ke Tracking" : "Pesanan Saya"}
        </Link>
      </main>
    );
  }

  const paidAt = receipt.issuedAt;
  const method = order.payments.find((payment) => payment.type === "items")?.bank ?? "BCA";
  const shareRevoked = Boolean(receipt.revokedAt);

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 print:bg-white print:p-0">
      <div className="print-hide mx-auto mb-4 flex max-w-2xl items-center justify-between gap-3">
        <Link href={`/orders/${order.code}`} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft hover:text-brand">
          <ArrowLeft className="h-3.5 w-3.5" /> Tracking order
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {receipt.shareToken && !shareRevoked && (
            <CopyButton
              value={typeof window !== "undefined" ? `${window.location.origin}/verify/${receipt.shareToken}` : ""}
              label="Salin Link Verifikasi"
              className="h-9 bg-card"
            />
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Kuitansi ${order.code}\n${receipt.receiptNo}\nTotal ${formatIDR(receipt.totalPaid)}\nStatus: LUNAS - TERVERIFIKASI\nHash: ${receipt.verificationHash}`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[10.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Kirim WA
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[10.5px] font-bold text-white hover:bg-brand-deep"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak / Simpan PDF
          </button>
        </div>
      </div>

      <article className="receipt-ticket print-area mx-auto max-w-2xl overflow-hidden rounded-2xl border border-line bg-card shadow-float print:max-w-none">
        <div className="h-1.5 w-full bg-gradient-to-r from-brand via-teal-500 to-emerald-400" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-dashed border-line pb-5 sm:flex-row sm:items-start">
            <Logo />
            <div className="text-left sm:text-right">
              <p className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">Kuitansi Pembayaran Sah</p>
              <p className="tnum mt-1 text-lg font-extrabold tracking-wide text-ink">{receipt.receiptNo}</p>
              <p className="mt-1 text-[10px] text-ink-faint">Diterbitkan {formatDateTime(receipt.issuedAt)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-line bg-surface-low px-3 py-2.5">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">Order · Trip</p>
              <p className="tnum mt-0.5 text-[11px] font-bold text-ink">
                #{order.code} · {trip.flag} {trip.title}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">Hash validasi escrow</p>
              <p className="tnum mt-0.5 text-[10px] font-semibold text-ink-soft">{receipt.verificationHash}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-white">
              <BadgeCheck className="h-3 w-3" /> LUNAS — TERVERIFIKASI
            </span>
          </div>

          {shareRevoked && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[9px] font-semibold text-rose-700">
              Tautan verifikasi publik untuk kuitansi ini sudah dicabut oleh admin. Kuitansi tetap sah untuk pemilik order.
            </div>
          )}

          <div className="mt-4 grid gap-3 text-[10px] sm:grid-cols-2">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">Ditagihkan kepada</p>
              <p className="mt-1 font-bold text-ink">{order.buyerName}</p>
              <p className="text-ink-faint">{order.buyerPhone}</p>
              <p className="mt-1 max-w-xs leading-relaxed text-ink-faint">
                {order.address.line}, {order.address.city}, {order.address.province} {order.address.postalCode}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">Metode pembayaran</p>
              <p className="mt-1 font-bold text-ink">Transfer manual · {method}</p>
              <p className="text-ink-faint">Dikonfirmasi {formatDateTime(paidAt)}</p>
              <p className="text-ink-faint">Kode unik {order.uniqueCode}</p>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border border-line">
            <table className="w-full text-left text-[10px]">
              <thead className="bg-surface-low text-[8px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-bold">Barang</th>
                  <th className="px-2 py-2 text-center font-bold">Qty</th>
                  <th className="px-3 py-2 text-right font-bold">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-ink">{item.nameSnapshot}</p>
                      <p className="mt-0.5 text-[8.5px] text-ink-faint">
                        {item.variantLabel} · {item.store} · {item.country}
                      </p>
                    </td>
                    <td className="px-2 py-2.5 text-center font-semibold text-ink">{item.qty}</td>
                    <td className="tnum px-3 py-2.5 text-right font-semibold text-ink">{formatIDR(item.unitPriceIdr * item.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-3 rounded-xl bg-surface-low p-2.5">
              <QrMark seed={receipt.verificationHash} />
              <div className="max-w-[210px] text-[8px] leading-relaxed text-ink-faint">
                <p className="font-bold uppercase tracking-wider text-ink-muted">Verifikasi kuitansi</p>
                <p className="mt-1">
                  Pindai QR atau masukkan hash di halaman verifikasi TitipGo. Kuitansi tidak dapat diedit setelah terbit;
                  koreksi dilakukan dengan void dan kuitansi pengganti.
                </p>
                <p className="mt-1 inline-flex items-center gap-1 font-semibold text-brand">
                  <ShieldCheck className="h-2.5 w-2.5" /> escrow.titipgo.id/verify
                </p>
              </div>
            </div>
            <div className="w-full max-w-[260px] space-y-1.5 text-[10px]">
              <div className="flex justify-between text-ink-soft">
                <span>Subtotal barang</span>
                <span className="tnum font-semibold">{formatIDR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-soft">
                <span>Handling fee jastip</span>
                <span className="tnum font-semibold">{formatIDR(order.feeTotal)}</span>
              </div>
              <div className="flex justify-between text-ink-soft">
                <span>Kode unik</span>
                <span className="tnum font-semibold">+{order.uniqueCode}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <span className="font-bold text-ink">Total nilai pembayaran</span>
                <span className="tnum text-base font-extrabold text-brand">{formatIDR(receipt.totalPaid)}</span>
              </div>
              <p className="text-right text-[8px] text-ink-muted">Biaya barang &amp; fee escrow terverifikasi</p>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-dashed border-line pt-4 text-[8.5px] leading-relaxed text-ink-muted sm:flex-row sm:items-center">
            <p>
              Kuitansi ini diterbitkan secara elektronik sesuai UU ITE dan sah tanpa tanda tangan basah.
              <br />
              TitipGo Escrow Gateway · PT Titip Niaga Nusantara · Jakarta, Indonesia
            </p>
            <div className="flex items-center gap-1.5 font-bold text-brand">
              <Check className="h-3 w-3" /> ESCROW VERIFIED
            </div>
          </div>
        </div>
      </article>

      <div className="print-hide mx-auto mt-4 flex max-w-2xl items-center justify-center gap-2 text-[9.5px] text-ink-muted">
        <Download className="h-3 w-3" /> Gunakan tombol Cetak lalu pilih “Save as PDF” untuk menyimpan kuitansi.
      </div>
    </main>
  );
}
