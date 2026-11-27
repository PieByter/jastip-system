"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BadgeCheck, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDateTime, formatIDR } from "@/lib/format";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function VerifyReceiptPage() {
  const params = useParams<{ token: string }>();
  const { state, hydrated } = useJastip();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const order = state.orders.find((entry) => entry.receipt?.shareToken === params.token);
  const receipt = order?.receipt;
  const expired = receipt?.shareExpiresAt && now !== null ? new Date(receipt.shareExpiresAt).getTime() < now : false;
  const revoked = Boolean(receipt?.revokedAt);
  const valid = Boolean(order && receipt && !expired && !revoked);

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-line bg-card px-4 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" />
            <Link href="/" className="inline-flex items-center gap-1 text-[10px] font-bold text-ink-soft hover:text-brand">
              <ArrowLeft className="h-3.5 w-3.5" /> Etalase
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <div className="mb-4 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-brand">
            <ShieldCheck className="h-3 w-3" /> Verifikasi Kuitansi Publik
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink">Cek keaslian kuitansi TitipGo</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-faint">
            Halaman ini memvalidasi token tautan kuitansi. Kode order tidak dapat dipakai sebagai kunci akses.
          </p>
        </div>

        {!hydrated ? (
          <div className="h-64 animate-pulse rounded-2xl bg-surface-high/70" />
        ) : valid && order && receipt ? (
          <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-float">
            <div className="h-1.5 w-full bg-gradient-to-r from-brand via-teal-500 to-emerald-400" />
            <div className="p-6">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">Status: LUNAS — TERVERIFIKASI</p>
                    <p className="tnum mt-0.5 text-lg font-extrabold text-ink">{receipt.receiptNo}</p>
                    <p className="text-[9.5px] text-ink-faint">Diterbitkan {formatDateTime(receipt.issuedAt)}</p>
                  </div>
                </div>
                <BadgeCheck className="h-8 w-8 text-brand" />
              </div>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {[
                  ["Order", `#${order.code}`],
                  ["Trip", `${order.items[0]?.flag ?? "🌏"} ${state.trips.find((trip) => trip.id === order.tripId)?.title ?? "—"}`],
                  ["Buyer", order.buyerName],
                  ["Metode", `Transfer manual · ${order.payments.find((payment) => payment.type === "items")?.bank ?? "BCA"}`],
                  ["Hash validasi", receipt.verificationHash],
                  ["Total pembayaran", formatIDR(receipt.totalPaid)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-surface-low px-3 py-2">
                    <p className="text-[8px] font-bold uppercase tracking-wider text-ink-muted">{label}</p>
                    <p className="tnum mt-0.5 text-[10px] font-semibold text-ink">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-dashed border-line bg-surface-low px-3 py-2.5 text-[9px] leading-relaxed text-ink-faint">
                Kuitansi tidak dapat diedit setelah terbit. Koreksi dilakukan dengan void dan penerbitan kuitansi
                pengganti. Tautan ini memiliki masa berlaku dan dapat dicabut oleh admin.
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-rose-200 bg-card p-6 text-center shadow-card">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <XCircle className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-ink">Kuitansi tidak ditemukan atau tidak valid</h2>
            <p className="mt-1 text-[10.5px] leading-relaxed text-ink-faint">
              Tautan mungkin kedaluwarsa, sudah dicabut, atau bukan dari data demo browser ini. Di produksi, verifikasi
              dilakukan terhadap hash di database dengan token 128-bit.
            </p>
            <Link href="/" className="mt-4 inline-flex rounded-xl bg-brand px-4 py-2 text-[10px] font-bold text-white">
              Kembali ke Etalase
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
