import Link from "next/link";
import { BadgeCheck, Landmark, ReceiptText, ShieldCheck, Timer, Truck } from "lucide-react";

const TRUST = [
  {
    icon: ShieldCheck,
    title: "100% Original Guarantee",
    description: "Barang dibeli langsung dari official store / flagship store dengan struk fisik & digital.",
  },
  {
    icon: ReceiptText,
    title: "Transparan Tanpa Hidden Fee",
    description: "Rincian harga beli, kurs, handling fee, dan handling barang terlihat sebelum bayar.",
  },
  {
    icon: Landmark,
    title: "Rekening Bersama / Escrow",
    description: "Dana pre-order aman dalam penampungan bersama hingga transaksi lolos sortir.",
  },
  {
    icon: Truck,
    title: "Resi & Tracking Real-time",
    description: "Update status barang dari toko overseas, koper, hingga kurir domestik di rumah.",
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-line bg-card">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((item) => (
            <div key={item.title} className="flex gap-3 rounded-xl border border-line bg-surface-low/50 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <item.icon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[11px] font-bold text-ink">{item.title}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-faint">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-[10.5px] text-amber-900/80 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              <strong className="font-bold text-amber-900">Ketentuan Ongkir Domestik:</strong> Ongkir kurir lokal
              (JNE/SiCepat/Instant) dihitung dan ditagih pasca-kedatangan barang di sortir hub Jakarta.
            </span>
          </p>
          <span className="shrink-0 rounded-full bg-card px-3 py-1 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
            ETA 18 – 22 Des 2026
          </span>
        </div>

        <div className="mt-7 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-bold text-ink">TitipGo · PT Titip Niaga Nusantara</p>
            <p className="mt-1 text-[10px] text-ink-muted">© 2026 TitipGo. Prototype demo berdasarkan PRD v0.1. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px] font-medium text-ink-faint">
            <Link href="/terms" className="hover:text-brand">Syarat &amp; Ketentuan</Link>
            <Link href="/privacy" className="hover:text-brand">Kebijakan Privasi</Link>
            <Link href="/verify" className="hover:text-brand">Verifikasi Kuitansi</Link>
            <Link href="/faq" className="hover:text-brand">Bantuan CS</Link>
            <Link href="/trips" className="hover:text-brand">Trip Aktif</Link>
            <span className="inline-flex items-center gap-1 text-brand">
              <BadgeCheck className="h-3.5 w-3.5" /> WCAG AA
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
