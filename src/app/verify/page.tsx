"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, Copy, QrCode, ReceiptText, Search, ShieldCheck } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function VerifyIndexPage() {
  const router = useRouter();
  const { state, user } = useJastip();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const receipts = state.orders.filter((order) => order.receipt?.shareToken);
  const myReceipts = receipts.filter((order) => user && order.userId === user.id);
  const demoReceipt = receipts[0];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = token.trim();
    if (!raw) {
      setError("Masukkan token atau tautan verifikasi.");
      return;
    }
    const parsed = raw.includes("/verify/") ? raw.split("/verify/").pop() ?? "" : raw;
    const clean = parsed.split(/[?#]/)[0];
    if (!clean) {
      setError("Token tidak valid.");
      return;
    }
    setError("");
    router.push(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[900px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-2xl border border-line bg-card px-5 py-7 text-center shadow-card sm:rounded-3xl sm:px-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-52 w-52 rounded-full bg-brand-soft blur-3xl" />
          <div className="relative mx-auto flex max-w-lg flex-col items-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.16em] text-brand">Verifikasi Kuitansi Publik</p>
            <h1 className="mt-1 text-[25px] font-extrabold tracking-tight text-ink">Cek keaslian kuitansi TitipGo</h1>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-faint">
              Tempel tautan verifikasi atau token dari kuitansi. Halaman ini tidak memerlukan login dan tidak memakai
              kode order sebagai kunci akses.
            </p>

            <form onSubmit={submit} className="mt-4 flex w-full flex-col gap-2 sm:flex-row">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-surface-low px-3">
                <QrCode className="h-4 w-4 text-ink-muted" />
                <input
                  value={token}
                  onChange={(event) => {
                    setToken(event.target.value);
                    setError("");
                  }}
                  placeholder="https://.../verify/token atau token 32 karakter"
                  className="h-10 w-full bg-transparent text-[10.5px] outline-none placeholder:text-ink-muted"
                />
              </div>
              <button type="submit" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[10.5px] font-bold text-white hover:bg-brand-deep">
                <Search className="h-3.5 w-3.5" /> Verifikasi
              </button>
            </form>
            {error && <p className="mt-1.5 text-[9px] font-medium text-rose-600">{error}</p>}
            {demoReceipt?.receipt && (
              <p className="mt-2 text-[8.5px] text-ink-muted">
                Coba token demo:{" "}
                <Link href={`/verify/${demoReceipt.receipt.shareToken}`} className="font-mono font-semibold text-brand hover:underline">
                  {demoReceipt.receipt.shareToken}
                </Link>
              </p>
            )}
          </div>
        </section>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { step: "01", title: "Token tautan", text: "Kuitansi membawa token acak, bukan kode order." },
            { step: "02", title: "Hash validasi", text: "Hash dicocokkan dengan data penerbitan kuitansi." },
            { step: "03", title: "Status lunas", text: "Hanya pembayaran terkonfirmasi yang berstatus terverifikasi." },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-line bg-card p-3.5">
              <p className="tnum text-[9px] font-black text-brand">{item.step}</p>
              <p className="mt-1 text-[10px] font-bold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[8.5px] leading-relaxed text-ink-faint">{item.text}</p>
            </div>
          ))}
        </div>

        {myReceipts.length > 0 && (
          <section className="mt-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                <ReceiptText className="h-4 w-4 text-brand" /> Kuitansi dari akunmu
              </h2>
              <Link href="/orders" className="inline-flex items-center gap-1 text-[9px] font-bold text-brand">
                Semua pesanan <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-2 space-y-2">
              {myReceipts.slice(0, 4).map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-card px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <BadgeCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="tnum text-[9.5px] font-bold text-ink">{order.receipt?.receiptNo}</p>
                      <p className="text-[8px] text-ink-faint">
                        #{order.code} · {formatDate(order.receipt?.issuedAt ?? order.createdAt)} · {formatIDR(order.receipt?.totalPaid ?? order.total)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(`${window.location.origin}/verify/${order.receipt?.shareToken}`)}
                      className="rounded-lg border border-line px-2 py-1.5 text-[8px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand"
                    >
                      <Copy className="mr-1 inline h-2.5 w-2.5" /> Salin link
                    </button>
                    <Link href={`/verify/${order.receipt?.shareToken}`} className="rounded-lg bg-brand px-2.5 py-1.5 text-[8px] font-bold text-white">
                      Buka
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
