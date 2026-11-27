"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Banknote,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileCheck2,
  MessageCircle,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDate, formatDateTime, formatIDR } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminButton, AdminField, AdminPageHeader, AdminStat, inputClass } from "@/components/admin/admin-ui";
import { Modal, cn } from "@/components/ui";
import type { Order, OrderRequest } from "@/lib/types";

type RequestRow = { order: Order; request: OrderRequest };

function defaultCancellation(order: Order, feePct: number, threshold: number) {
  const eligible = order.items.filter((item) => item.unitPriceIdr * item.qty > threshold);
  const eligibleValue = eligible.reduce((sum, item) => sum + item.unitPriceIdr * item.qty, 0);
  const deduction = Math.round((eligibleValue * feePct) / 100);
  return { deduction, refund: Math.max(0, order.total - deduction), eligibleValue };
}

export default function AdminRequestsPage() {
  const { state, decideRequest, executeRefund, notify } = useJastip();
  const [tab, setTab] = useState<"open" | "approved" | "rejected">("open");
  const [typeFilter, setTypeFilter] = useState<"all" | "cancel" | "claim">("all");
  const [selected, setSelected] = useState<{ orderCode: string; requestId: string } | null>(null);
  const [decisionMode, setDecisionMode] = useState<"approve" | "reject" | null>(null);
  const [decisionText, setDecisionText] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [deduction, setDeduction] = useState("");
  const [execute, setExecute] = useState(false);
  const [proofName, setProofName] = useState("");
  const [refundProof, setRefundProof] = useState("");

  const rows: RequestRow[] = useMemo(() => {
    return state.orders
      .flatMap((order) => order.requests.map((request) => ({ order, request })))
      .sort((a, b) => new Date(b.request.createdAt).getTime() - new Date(a.request.createdAt).getTime());
  }, [state.orders]);

  const filtered = rows.filter(({ request }) => {
    if (request.status !== tab) return false;
    if (typeFilter !== "all" && request.type !== typeFilter) return false;
    return true;
  });

  const selectedRow = selected
    ? rows.find(({ order, request }) => order.code === selected.orderCode && request.id === selected.requestId) ?? null
    : null;
  const claimedItem = selectedRow?.request.type === "claim"
    ? selectedRow.order.items.find((item) => item.id === selectedRow.request.orderItemId)
    : undefined;
  const maxClaimRefund = claimedItem ? claimedItem.unitPriceIdr * claimedItem.qty : 0;

  const openCount = rows.filter(({ request }) => request.status === "open").length;
  const approvedCount = rows.filter(({ request }) => request.status === "approved").length;
  const rejectedCount = rows.filter(({ request }) => request.status === "rejected").length;
  const refundPending = state.orders
    .filter((order) => order.refund && order.refund.status === "pending")
    .reduce((sum, order) => sum + (order.refund?.amount ?? 0), 0);
  const refunded = state.orders
    .filter((order) => order.refund && order.refund.status === "executed")
    .reduce((sum, order) => sum + (order.refund?.amount ?? 0), 0);

  const openDecision = (mode: "approve" | "reject") => {
    if (!selectedRow) return;
    const { order, request } = selectedRow;
    setDecisionMode(mode);
    setDecisionText(
      mode === "approve"
        ? request.type === "cancel"
          ? "Pembatalan disetujui sesuai kebijakan potongan komisi."
          : "Klaim disetujui setelah bukti diperiksa."
        : request.type === "cancel"
          ? "Pembatalan ditolak karena barang sudah dibeli / di luar kebijakan."
          : "Klaim ditolak karena bukti tidak cukup.",
    );
    setProofName("");
    setExecute(false);
    if (request.type === "cancel") {
      const calc = defaultCancellation(order, state.settings.cancellationFeePct, state.settings.cancellationThresholdIdr);
      setDeduction(String(calc.deduction));
      setRefundAmount(String(calc.refund));
    } else {
      const line = order.items.find((item) => item.id === request.orderItemId);
      setDeduction("0");
      setRefundAmount(String(line ? line.unitPriceIdr * line.qty : order.subtotal));
    }
  };

  const submitDecision = () => {
    if (!selectedRow || !decisionMode) return;
    const { order, request } = selectedRow;
    const refundValue = decisionMode === "approve" ? Number(refundAmount.replace(/[^\d]/g, "")) || 0 : undefined;
    if (request.type === "claim" && decisionMode === "approve" && claimedItem) {
      const cap = claimedItem.unitPriceIdr * claimedItem.qty;
      if ((refundValue ?? 0) > cap) {
        notify("Nilai refund melebihi nilai baris.", `Maksimal ${formatIDR(cap)} untuk barang yang diklaim.`);
        return;
      }
    }
    decideRequest(order.code, request.id, {
      status: decisionMode === "approve" ? "approved" : "rejected",
      decision: decisionText.trim() || (decisionMode === "approve" ? "Disetujui." : "Ditolak."),
      refundAmount: refundValue,
      deduction: decisionMode === "approve" ? Number(deduction.replace(/[^\d]/g, "")) || 0 : undefined,
      executeRefund: decisionMode === "approve" && execute,
      refundProofName: proofName || undefined,
    });
    setDecisionMode(null);
    setSelected(null);
    setTab(decisionMode === "approve" ? "approved" : "rejected");
  };

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Perlindungan Buyer"
        title="Klaim & Refund"
        description="Review permintaan pembatalan dan klaim barang. Setujui dengan potongan komisi, tolak dengan alasan, lalu eksekusi refund manual beserta bukti transfer."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[9px] font-semibold text-ink-soft">
            <ShieldCheck className="h-3 w-3 text-brand" /> Kebijakan komisi {state.settings.cancellationFeePct}%
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStat label="Request terbuka" value={String(openCount)} note="perlu keputusan admin" tone={openCount > 0 ? "amber" : "default"} icon={Clock3} />
        <AdminStat label="Disetujui" value={String(approvedCount)} note="termasuk refund pending" icon={CheckCircle2} />
        <AdminStat label="Refund menunggu" value={formatIDR(refundPending)} note="belum ditransfer" tone={refundPending > 0 ? "amber" : "default"} icon={Banknote} />
        <AdminStat label="Refund dieksekusi" value={formatIDR(refunded)} note="total refund selesai" icon={ReceiptText} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
          <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1">
              {([
                ["open", `Terbuka ${openCount}`],
                ["approved", `Disetujui ${approvedCount}`],
                ["rejected", `Ditolak ${rejectedCount}`],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTab(value)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-[9.5px] font-bold transition",
                    tab === value ? "bg-brand text-white" : "text-ink-soft hover:bg-surface-low",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)} className="h-8 rounded-lg border border-line bg-card px-2 text-[9px] outline-none">
              <option value="all">Semua tipe</option>
              <option value="cancel">Pembatalan</option>
              <option value="claim">Klaim</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-mid text-ink-faint">
                <FileCheck2 className="h-5 w-5" />
              </span>
              <p className="mt-2 text-[11px] font-bold text-ink">Tidak ada request di tab ini</p>
              <p className="mt-1 max-w-sm text-[9px] leading-relaxed text-ink-faint">
                Buyer dapat mengajukan pembatalan setelah pembayaran lunas dan klaim setelah order berstatus DELIVERED.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filtered.map(({ order, request }) => {
                const active = selectedRow?.order.code === order.code && selectedRow?.request.id === request.id;
                const trip = state.trips.find((entry) => entry.id === order.tripId);
                return (
                  <button
                    key={request.id}
                    type="button"
                    onClick={() => {
                      setSelected({ orderCode: order.code, requestId: request.id });
                      setDecisionMode(null);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-surface-low",
                      active && "bg-brand-soft/60",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        request.type === "claim" ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600",
                      )}
                    >
                      {request.type === "claim" ? <ShieldCheck className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[9.5px] font-black tracking-wide text-brand">#{order.code}</p>
                        <span className="rounded-full bg-surface-mid px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-ink-soft">
                          {request.type === "claim" ? "Klaim" : "Pembatalan"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider",
                            request.status === "open" ? "bg-amber-100 text-amber-700" : request.status === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700",
                          )}
                        >
                          {request.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] font-bold text-ink">{order.buyerName} · {request.reason}</p>
                      <p className="mt-0.5 line-clamp-1 text-[8.5px] text-ink-faint">{request.description}</p>
                      <p className="mt-0.5 text-[8px] text-ink-muted">
                        {trip?.flag} {trip?.title} · {formatDateTime(request.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tnum text-[9px] font-bold text-ink">{formatIDR(order.total)}</p>
                      {request.refundAmount ? (
                        <p className="tnum mt-0.5 text-[8px] font-semibold text-brand">Refund {formatIDR(request.refundAmount)}</p>
                      ) : (
                        <p className="mt-0.5 text-[8px] text-ink-muted">Refund —</p>
                      )}
                    </div>
                    <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-3">
          {!selectedRow ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-card p-6 text-center shadow-card">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-surface-mid text-ink-faint">
                <MessageCircle className="h-5 w-5" />
              </span>
              <p className="mt-2 text-[11px] font-bold text-ink">Pilih request untuk ditinjau</p>
              <p className="mt-1 text-[9px] leading-relaxed text-ink-faint">
                Detail order, nilai refund, bukti, dan aksi keputusan akan muncul di sini.
              </p>
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">
                      {selectedRow.request.type === "claim" ? "Klaim Barang" : "Pembatalan Order"}
                    </p>
                    <p className="mt-0.5 text-[12px] font-extrabold text-ink">#{selectedRow.order.code}</p>
                    <p className="text-[9px] text-ink-faint">{selectedRow.order.buyerName} · {formatDate(selectedRow.order.createdAt)}</p>
                  </div>
                  <span className="rounded-full bg-surface-mid px-2 py-1 text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">
                    {selectedRow.request.status}
                  </span>
                </div>

                <div className="mt-2.5 rounded-xl bg-surface-low p-3 text-[9px] leading-relaxed text-ink-soft">
                  <p className="font-bold text-ink">Alasan buyer</p>
                  <p className="mt-0.5">{selectedRow.request.reason}</p>
                  {selectedRow.request.description && <p className="mt-1 text-ink-faint">{selectedRow.request.description}</p>}
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    {selectedRow.order.items.slice(0, 4).map((item) => (
                      <div key={item.id} className="relative h-8 w-8 overflow-hidden rounded-md border-2 border-white bg-surface-mid">
                        <Image src={item.image} alt="" fill sizes="32px" className="object-cover" />
                      </div>
                    ))}
                  </div>
                  <p className="line-clamp-2 flex-1 text-[8.5px] text-ink-faint">
                    {selectedRow.order.items.map((item) => item.nameSnapshot).join(" · ")}
                  </p>
                </div>

                {claimedItem && (
                  <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-[9px]">
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-amber-700">Barang diklaim</p>
                    <p className="mt-0.5 font-bold text-ink">{claimedItem.nameSnapshot}</p>
                    <p className="text-ink-faint">{claimedItem.variantLabel} · {claimedItem.qty} pcs · nilai maks refund {formatIDR(maxClaimRefund)}</p>
                  </div>
                )}

                {selectedRow.request.evidence && selectedRow.request.evidence.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-ink-muted">Bukti klaim ({selectedRow.request.evidence.length})</p>
                    <div className="mt-1 space-y-1">
                      {selectedRow.request.evidence.map((evidence) => (
                        <div key={evidence.id} className="flex items-center gap-1.5 rounded-lg bg-surface-low px-2 py-1.5 text-[8.5px]">
                          <span className="rounded bg-brand-soft px-1 py-0.5 text-[7px] font-bold uppercase text-brand">
                            {evidence.kind}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-semibold text-ink-soft">{evidence.name}</span>
                          <span className="text-ink-muted">{((evidence.size ?? 0) / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[9px]">
                  <div className="rounded-lg bg-surface-low px-2 py-1.5">
                    <p className="text-[7.5px] text-ink-muted">Total dibayar</p>
                    <p className="tnum font-bold text-ink">{formatIDR(selectedRow.order.payments.filter((payment) => payment.status === "confirmed").reduce((sum, payment) => sum + payment.amount, 0))}</p>
                  </div>
                  <div className="rounded-lg bg-surface-low px-2 py-1.5">
                    <p className="text-[7.5px] text-ink-muted">Status order</p>
                    <p className="font-bold text-ink">{selectedRow.order.status.replaceAll("_", " ")}</p>
                  </div>
                </div>

                {selectedRow.request.status === "open" ? (
                  <div className="mt-3 flex gap-2">
                    <AdminButton className="flex-1" onClick={() => openDecision("approve")}>
                      <Check className="h-3.5 w-3.5" /> Setujui
                    </AdminButton>
                    <AdminButton variant="secondary" className="flex-1" onClick={() => openDecision("reject")}>
                      <XCircle className="h-3.5 w-3.5" /> Tolak
                    </AdminButton>
                  </div>
                ) : (
                  <div className="mt-3">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Keputusan admin</p>
                    <p className="mt-1 rounded-lg bg-surface-low px-2.5 py-2 text-[9px] text-ink-soft">
                      {selectedRow.request.decision ?? "—"}
                      {selectedRow.request.refundAmount ? ` · refund ${formatIDR(selectedRow.request.refundAmount)}` : ""}
                    </p>
                  </div>
                )}

                {selectedRow.order.refund && (
                  <div className="mt-2.5 rounded-xl border border-dashed border-line p-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Refund</p>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase",
                          selectedRow.order.refund.status === "executed" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700",
                        )}
                      >
                        {selectedRow.order.refund.status}
                      </span>
                    </div>
                    <p className="tnum mt-1 text-sm font-extrabold text-ink">{formatIDR(selectedRow.order.refund.amount)}</p>
                    {selectedRow.order.refund.deduction ? (
                      <p className="mt-0.5 text-[8px] text-ink-faint">Potongan komisi {formatIDR(selectedRow.order.refund.deduction)}</p>
                    ) : null}
                    {selectedRow.order.refund.proofName && (
                      <p className="mt-1 text-[8px] text-ink-faint">Bukti transfer: {selectedRow.order.refund.proofName}</p>
                    )}
                    {selectedRow.order.refund.status === "pending" && (
                      <div className="mt-2">
                        <input
                          value={refundProof}
                          onChange={(event) => setRefundProof(event.target.value)}
                          placeholder="Nama bukti transfer refund..."
                          className="h-8 w-full rounded-lg border border-line px-2 text-[8.5px] outline-none focus:border-brand"
                        />
                        <AdminButton
                          size="sm"
                          className="mt-1.5 w-full"
                          onClick={() => {
                            executeRefund(selectedRow.order.code, refundProof || undefined, "Refund dieksekusi dari panel admin.");
                            setRefundProof("");
                          }}
                        >
                          <Banknote className="h-3 w-3" /> Tandai Refund Ditransfer
                        </AdminButton>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {selectedRow.request.status === "open" && (
                <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Simulasi keputusan</p>
                  <div className="mt-2 space-y-1.5 text-[8.5px]">
                    <div className="flex justify-between">
                      <span className="text-ink-faint">Anda dapat menyetujui dengan refund</span>
                      <BadgeCheck className="h-3 w-3 text-brand" />
                    </div>
                    <p className="text-ink-faint">
                      {selectedRow.request.type === "cancel"
                        ? `Potongan ${state.settings.cancellationFeePct}% hanya untuk baris di atas ${formatIDR(state.settings.cancellationThresholdIdr)}.`
                        : "Nilai refund tidak boleh melebihi nilai barang yang diklaim."}
                    </p>
                  </div>
                </section>
              )}
            </>
          )}
        </aside>
      </div>

      <Modal open={Boolean(decisionMode && selectedRow)} onClose={() => setDecisionMode(null)} className="sm:max-w-md" labelledBy="decision-title">
        {selectedRow && decisionMode && (
          <div className="p-6 pt-10 sm:pt-7">
            <div className="flex items-start gap-2">
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", decisionMode === "approve" ? "bg-brand-soft text-brand" : "bg-rose-50 text-rose-600")}>
                {decisionMode === "approve" ? <Check className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </span>
              <div>
                <h2 id="decision-title" className="text-base font-extrabold text-ink">
                  {decisionMode === "approve" ? "Setujui Permintaan" : "Tolak Permintaan"}
                </h2>
                <p className="mt-0.5 text-[9.5px] text-ink-faint">
                  #{selectedRow.order.code} · {selectedRow.request.type === "claim" ? "Klaim" : "Pembatalan"} · {selectedRow.order.buyerName}
                </p>
              </div>
            </div>

            <AdminField label="Keputusan / alasan" className="mt-3">
              <textarea value={decisionText} onChange={(event) => setDecisionText(event.target.value)} rows={3} className="w-full rounded-lg border border-line px-2.5 py-2 text-[10px] outline-none focus:border-brand" />
            </AdminField>

            {decisionMode === "approve" && (
              <>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <AdminField label="Deduction (Rp)">
                    <input value={deduction} onChange={(event) => setDeduction(event.target.value)} className={inputClass} />
                  </AdminField>
                  <AdminField
                    label="Refund amount (Rp)"
                    hint={
                      selectedRow.request.type === "claim" && claimedItem
                        ? `Maksimal ${formatIDR(maxClaimRefund)} sesuai nilai baris.`
                        : undefined
                    }
                  >
                    <input value={refundAmount} onChange={(event) => setRefundAmount(event.target.value)} className={inputClass} />
                  </AdminField>
                </div>
                <AdminField label="Nama bukti transfer refund" className="mt-2" hint="Opsional untuk demo; di produksi upload ke bucket private.">
                  <input value={proofName} onChange={(event) => setProofName(event.target.value)} className={inputClass} placeholder="bukti_refund_8823.jpg" />
                </AdminField>
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-[9px] font-semibold text-ink-soft">
                  <input type="checkbox" checked={execute} onChange={(event) => setExecute(event.target.checked)} className="h-3.5 w-3.5 accent-teal-700" />
                  Tandai refund sudah ditransfer sekarang
                </label>
              </>
            )}

            <div className="mt-4 flex gap-2">
              <AdminButton variant="secondary" className="flex-1" onClick={() => setDecisionMode(null)}>Batal</AdminButton>
              <AdminButton
                className="flex-1"
                variant={decisionMode === "approve" ? "primary" : "danger"}
                onClick={() => {
                  if (!decisionText.trim()) {
                    notify("Keputusan / alasan wajib diisi.");
                    return;
                  }
                  submitDecision();
                }}
              >
                {decisionMode === "approve" ? "Setujui" : "Tolak"}
              </AdminButton>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
