"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, Check, Coins, Database, Percent, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatIDR } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminButton, AdminField, AdminPageHeader, inputClass } from "@/components/admin/admin-ui";
import type { Settings } from "@/lib/types";

export default function AdminSettingsPage() {
  const { state, updateSettings, resetDemo, notify } = useJastip();
  const [draft, setDraft] = useState<Settings>(state.settings);

  useEffect(() => {
    setDraft(state.settings);
  }, [state.settings]);

  const save = () => {
    updateSettings({
      defaultFeePct: Math.max(0, Number(draft.defaultFeePct) || 0),
      cancellationFeePct: Math.max(0, Number(draft.cancellationFeePct) || 0),
      cancellationThresholdIdr: Math.max(0, Number(draft.cancellationThresholdIdr) || 0),
      claimWindowHours: Math.max(1, Number(draft.claimWindowHours) || 1),
      paymentExpiryHours: Math.max(1, Number(draft.paymentExpiryHours) || 1),
      shippingPaymentDeadlineHours: Math.max(1, Number(draft.shippingPaymentDeadlineHours) || 1),
    });
    notify("Pengaturan tersimpan.", "Nilai baru berlaku untuk order dan permintaan berikutnya.");
  };

  const sampleFee = Math.round((250000 * (Number(draft.defaultFeePct) || 0)) / 100);
  const sampleCancelDeduction = Math.round((250000 * (Number(draft.cancellationFeePct) || 0)) / 100);

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Konfigurasi"
        title="Pengaturan Platform"
        description="Atur fee default, kebijakan pembatalan, jendela klaim, dan batas waktu pembayaran. Snapshot order lama tidak berubah."
        actions={
          <AdminButton onClick={save}>
            <Save className="h-3.5 w-3.5" /> Simpan Pengaturan
          </AdminButton>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Percent className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[12px] font-extrabold text-ink">Fee & pembatalan</h2>
                <p className="mt-0.5 text-[9px] text-ink-faint">Dipakai untuk order baru dan perhitungan refund.</p>
              </div>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <AdminField label="Fee jastip default (%)" hint="Jika item tidak punya fee khusus.">
                <input value={draft.defaultFeePct} onChange={(event) => setDraft({ ...draft, defaultFeePct: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
              <AdminField label="Komisi pembatalan (%)" hint="Hanya untuk baris di atas threshold.">
                <input value={draft.cancellationFeePct} onChange={(event) => setDraft({ ...draft, cancellationFeePct: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
              <AdminField label="Threshold pembatalan (Rp)" hint="Baris di bawah ini tanpa potongan.">
                <input value={draft.cancellationThresholdIdr} onChange={(event) => setDraft({ ...draft, cancellationThresholdIdr: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-surface-low px-3 py-2 text-[9px]">
                <p className="text-ink-muted">Contoh fee barang Rp250.000</p>
                <p className="tnum mt-0.5 font-extrabold text-ink">{formatIDR(sampleFee)}</p>
              </div>
              <div className="rounded-lg bg-surface-low px-3 py-2 text-[9px]">
                <p className="text-ink-muted">Potongan batal barang Rp250.000</p>
                <p className="tnum mt-0.5 font-extrabold text-ink">{formatIDR(sampleCancelDeduction)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <CalendarClock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[12px] font-extrabold text-ink">Batas waktu & klaim</h2>
                <p className="mt-0.5 text-[9px] text-ink-faint">Job otomatis berjalan setiap menit untuk expiry dan auto-complete.</p>
              </div>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <AdminField label="Batas bayar order (jam)" hint="Default 24 jam; kuota dirilis saat expiry.">
                <input value={draft.paymentExpiryHours} onChange={(event) => setDraft({ ...draft, paymentExpiryHours: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
              <AdminField label="Jendela klaim (jam)" hint="Dibuka setelah DELIVERED.">
                <input value={draft.claimWindowHours} onChange={(event) => setDraft({ ...draft, claimWindowHours: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
              <AdminField label="Batas bayar ongkir (jam)" hint="Barang ditahan, bukan dibatalkan.">
                <input value={draft.shippingPaymentDeadlineHours} onChange={(event) => setDraft({ ...draft, shippingPaymentDeadlineHours: Number(event.target.value) })} type="number" className={inputClass} />
              </AdminField>
            </div>
            <div className="mt-3 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[8.5px] leading-relaxed text-amber-900/80">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
              Order PENDING_PAYMENT yang melewati batas akan otomatis EXPIRED dan kuota bagasi dikembalikan. Order
              DELIVERED tanpa klaim aktif akan otomatis COMPLETED setelah jendela klaim berakhir.
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-mid text-ink-soft">
                <Coins className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[12px] font-extrabold text-ink">Rekening escrow & dokumen</h2>
                <p className="mt-0.5 text-[9px] text-ink-faint">Konfigurasi statis untuk demo.</p>
              </div>
            </div>
            <div className="mt-3 grid gap-2 text-[9px] sm:grid-cols-2">
              <div className="rounded-lg border border-line px-3 py-2">
                <p className="text-ink-muted">Bank escrow</p>
                <p className="mt-0.5 font-bold text-ink">BCA · PT TitipGo Solusi Global</p>
                <p className="tnum text-ink-soft">8820-1928-33</p>
              </div>
              <div className="rounded-lg border border-line px-3 py-2">
                <p className="text-ink-muted">Versi T&C aktif</p>
                <p className="mt-0.5 font-bold text-ink">v1.2 · 26 Nov 2026</p>
                <p className="text-ink-soft">Disetujui saat checkout</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold text-ink">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Ringkasan Data Demo
            </h2>
            <div className="mt-2 space-y-1.5 text-[9px]">
              {[
                ["Item katalog", `${state.items.filter((item) => !item.deletedAt).length} item`],
                ["Order", `${state.orders.length} order`],
                ["Request terbuka", `${state.orders.reduce((count, order) => count + order.requests.filter((request) => request.status === "open").length, 0)} request`],
                ["Audit log", `${state.auditLogs.length} entri`],
                ["Penyimpanan", "Browser localStorage"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between rounded-lg bg-surface-low px-2.5 py-1.5">
                  <span className="text-ink-faint">{label}</span>
                  <span className="font-bold text-ink">{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-line bg-surface-low/70 p-3">
              <p className="flex items-center gap-1.5 text-[9px] font-bold text-ink">
                <Database className="h-3 w-3 text-brand" /> Reset data demo
              </p>
              <p className="mt-1 text-[8px] leading-relaxed text-ink-faint">
                Mengembalikan seed awal, menghapus order demo, bukti upload, dan audit log.
              </p>
              <AdminButton
                variant="secondary"
                size="sm"
                className="mt-2 w-full"
                onClick={() => {
                  if (window.confirm("Reset seluruh data demo ke kondisi awal?")) resetDemo();
                }}
              >
                <RotateCcw className="h-3 w-3" /> Reset Sekarang
              </AdminButton>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-gradient-to-br from-brand to-brand-deep p-4 text-white shadow-card">
            <p className="flex items-center gap-1.5 text-[10px] font-bold">
              <Check className="h-3.5 w-3.5" /> Catatan implementasi
            </p>
            <p className="mt-1 text-[8.5px] leading-relaxed text-teal-50/85">
              Pengaturan ini sudah tersambung ke pricing order baru, sweep expiry, auto-complete klaim, dan default
              refund pembatalan. Di produksi, simpan di tabel settings dengan audit log.
            </p>
          </section>
        </aside>
      </div>

      <div className="mt-4 flex justify-end">
        <AdminButton onClick={save}>
          <Save className="h-3.5 w-3.5" /> Simpan Pengaturan
        </AdminButton>
      </div>
    </AdminShell>
  );
}
