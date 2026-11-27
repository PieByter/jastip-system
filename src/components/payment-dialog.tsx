"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock3, Landmark, LockKeyhole } from "lucide-react";
import type { Order, PaymentType } from "@/lib/types";
import { useJastip } from "@/lib/store";
import { formatIDR, isoAddHours } from "@/lib/format";
import { Modal, CopyButton } from "./ui";
import { Countdown } from "./countdown";
import { ProofUpload, type ProofFile } from "./proof-upload";

export function PaymentDialog({
  open,
  onClose,
  order,
  type,
}: {
  open: boolean;
  onClose: () => void;
  order: Order;
  type: PaymentType;
}) {
  const { submitPayment, notify } = useJastip();
  const [proof, setProof] = useState<ProofFile | null>(null);
  const [bank, setBank] = useState("BCA");
  const [sender, setSender] = useState(order.buyerName);
  const [transferTime, setTransferTime] = useState("");
  const [agreed, setAgreed] = useState(false);
  const amount = type === "items" ? order.total : order.shippingCost ?? 0;
  const deadline = type === "items" ? order.expiresAt : isoAddHours(72);

  useEffect(() => {
    if (!open) return;
    setProof(null);
    setSender(order.buyerName);
    setAgreed(false);
  }, [open, order.buyerName]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!proof) {
      notify("Unggah bukti transfer dulu.", "Format JPG/PNG/WebP/PDF maksimal 5 MB.");
      return;
    }
    if (!agreed) {
      notify("Centang persetujuan pencocokan nominal & kode unik.");
      return;
    }
    submitPayment(order.code, type, {
      proof: { url: proof.url, name: proof.name },
      bank,
      sender,
      transferTime,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} className="sm:max-w-lg" labelledBy="payment-dialog-title">
      <form onSubmit={submit} className="p-6 pt-10 sm:pt-8">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Landmark className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 id="payment-dialog-title" className="text-base font-extrabold text-ink">
              {type === "items" ? "Upload Bukti Pembayaran" : "Bayar Ongkir Domestik"}
            </h2>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-faint">
              Order <strong className="text-ink">{order.code}</strong> ·{" "}
              {type === "items" ? "Transfer titipan barang + fee jastip" : "Pelunasan ongkir sebelum paket diserahkan"}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-surface-low p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">Jumlah transfer tepat</p>
              <p className="tnum mt-0.5 text-2xl font-extrabold text-brand">{formatIDR(amount)}</p>
              {type === "items" && (
                <p className="mt-0.5 text-[9px] text-ink-faint">
                  Termasuk kode unik <strong className="text-ink">+{order.uniqueCode}</strong> agar tercocokkan otomatis
                </p>
              )}
            </div>
            <CopyButton value={String(amount)} label="Salin" />
          </div>
          <div className="mt-3 flex items-end justify-between border-t border-dashed border-line pt-2.5">
            <div>
              <p className="text-[8.5px] text-ink-faint">BCA · a.n. PT TitipGo Solusi Global</p>
              <p className="tnum text-sm font-extrabold text-ink">8820-1928-33</p>
            </div>
            <CopyButton value="8820192833" label="Salin Rekening" />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-[10px] font-semibold text-amber-800">
            <Clock3 className="h-3.5 w-3.5 shrink-0" /> Batas waktu
          </div>
          <Countdown target={deadline} variant="inline" className="text-[11px] text-amber-800" />
        </div>

        <div className="mt-3">
          <ProofUpload value={proof} onChange={setProof} />
          <button
            type="button"
            onClick={() =>
              setProof({
                url: "/payment-proof.jpg",
                name: "bukti_transfer_demo.jpg",
                size: 17360,
                type: "image/jpeg",
              })
            }
            className="mt-1.5 text-[9.5px] font-semibold text-brand hover:underline"
          >
            Gunakan contoh bukti transfer (demo)
          </button>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Nama pemilik rekening</label>
            <input
              value={sender}
              onChange={(event) => setSender(event.target.value)}
              className="h-9 w-full rounded-lg border border-line px-2.5 text-[10px] outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Waktu transfer</label>
            <input
              type="time"
              value={transferTime}
              onChange={(event) => setTransferTime(event.target.value)}
              className="h-9 w-full rounded-lg border border-line px-2.5 text-[10px] outline-none focus:border-brand"
            />
          </div>
        </div>
        <div className="mt-2">
          <label className="mb-1 block text-[9px] font-semibold text-ink-faint">Bank asal</label>
          <select
            value={bank}
            onChange={(event) => setBank(event.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none"
          >
            {["BCA", "Mandiri", "BNI", "BRI", "CIMB Niaga", "Permata", "Bank lain"].map((entry) => (
              <option key={entry}>{entry}</option>
            ))}
          </select>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg bg-surface-low px-3 py-2 text-[9px] leading-relaxed text-ink-faint">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-teal-700"
          />
          <span>
            Saya memastikan nominal dan 3 digit kode unik sudah sesuai. Bukti akan diverifikasi admin dan status order
            diperbarui otomatis.
          </span>
        </label>

        <button
          type="submit"
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[12px] font-bold text-white shadow-sm transition hover:bg-brand-deep"
        >
          Kirim Bukti Pembayaran <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-2 flex items-center justify-center gap-1 text-[8.5px] text-ink-muted">
          <LockKeyhole className="h-3 w-3" /> Bukti disimpan di bucket private, hanya admin &amp; kamu yang bisa lihat.
        </p>
      </form>
    </Modal>
  );
}
