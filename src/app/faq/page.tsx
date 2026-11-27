"use client";

import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Clock3,
  CreditCard,
  HelpCircle,
  Mail,
  MessageCircle,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const FAQ_GROUPS = [
  {
    title: "Order & pembayaran",
    icon: CreditCard,
    items: [
      {
        q: "Bagaimana cara titip barang di TitipGo?",
        a: "Pilih barang dari trip yang sedang buka, tambahkan ke keranjang, lalu checkout. Setelah order dibuat, transfer sesuai nominal + kode unik dan unggah bukti pembayaran. Admin akan memverifikasi sebelum shopper berbelanja.",
      },
      {
        q: "Kenapa nominal transfer berbeda dari harga barang?",
        a: "Total transfer terdiri dari subtotal barang, handling fee jastip, dan kode unik 3 digit. Kode unik membantu admin mencocokkan pembayaran secara otomatis.",
      },
      {
        q: "Berapa lama batas pembayaran?",
        a: "Default 24 jam sejak order dibuat. Kalau lewat batas, order otomatis EXPIRED dan kuota bagasi dikembalikan ke etalase. Batas ini bisa diubah admin di Pengaturan.",
      },
      {
        q: "Apakah bisa membatalkan order?",
        a: "Sebelum membayar, buyer bisa membatalkan langsung. Setelah PAID, pembatalan harus diajukan ke admin. Jika disetujui sebelum barang dibeli, refund dipotong komisi sesuai kebijakan.",
      },
    ],
  },
  {
    title: "Pengiriman & ongkir",
    icon: Truck,
    items: [
      {
        q: "Mengapa ongkir tidak dihitung di checkout?",
        a: "Ongkir domestik baru diketahui setelah paket ditimbang ulang di sortir hub Jakarta. Ongkir ditagih terpisah saat barang tiba, sesuai berat aktual dan kurir yang dipilih.",
      },
      {
        q: "Apa saja metode serah terima?",
        a: "Kurir reguler (JNE/SiCepat), instant/same-day (Gojek/Grab), atau self-pickup di hub Jakarta. COD belum tersedia di MVP.",
      },
      {
        q: "Bagaimana cara melacak paket?",
        a: "Buka halaman Tracking Pesanan. Timeline menampilkan order dibuat, pembayaran, belanja, in transit, tiba di hub, pelunasan ongkir, pengiriman, sampai diterima.",
      },
    ],
  },
  {
    title: "Klaim, refund & kuitansi",
    icon: ShieldCheck,
    items: [
      {
        q: "Kapan klaim bisa diajukan?",
        a: "Setelah admin menandai order DELIVERED. Jendela klaim default 2x24 jam dan berlaku per baris barang. Sertakan foto detail dan video unboxing tanpa cut.",
      },
      {
        q: "Bagaimana proses refund?",
        a: "Admin meninjau bukti, lalu memutuskan refund penuh, sebagian, atau menolak dengan alasan. Refund dieksekusi manual ke rekening buyer dan bukti transfer diunggah admin.",
      },
      {
        q: "Apakah kuitansi saya sah?",
        a: "Setiap pembayaran yang dikonfirmasi menerbitkan kuitansi digital bernomor urut dengan hash verifikasi. Tautan verifikasi bisa dicabut admin, dan kuitansi tetap dapat diunduh pemilik order.",
      },
    ],
  },
  {
    title: "Keamanan & akun",
    icon: PackageCheck,
    items: [
      {
        q: "Apakah dana saya aman?",
        a: "Dana pembayaran ditahan di escrow TitipGo sampai barang lolos sortir Jakarta. Dana tidak diteruskan ke traveler sebelum barang terverifikasi.",
      },
      {
        q: "Siapa yang bisa melihat bukti pembayaran?",
        a: "Hanya admin dan pemilik order. Di produksi, file disimpan di private bucket dan diakses lewat signed URL berumur pendek. Setiap akses admin dicatat di audit log.",
      },
      {
        q: "Bagaimana mengubah alamat?",
        a: "Buka Akun & Alamat untuk mengubah alamat utama. Alamat yang sudah dipakai order lama tersimpan sebagai snapshot dan tidak berubah.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-2xl border border-line bg-card px-5 py-6 shadow-card sm:rounded-3xl sm:px-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-soft blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-brand">
                <HelpCircle className="h-3.5 w-3.5" /> Pusat Bantuan
              </p>
              <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-ink">Ada yang bisa kami bantu?</h1>
              <p className="mt-1.5 max-w-xl text-[11.5px] leading-relaxed text-ink-faint">
                Pelajari alur titipan, pembayaran escrow, ongkir, klaim, dan kuitansi. Kalau masih bingung, CS siap
                membantu lewat WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://wa.me/628110001111?text=Halo%20CS%20TitipGo%2C%20saya%20butuh%20bantuan"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-[10px] font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Chat CS
              </a>
              <Link href="/verify" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2 text-[10px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                <ReceiptText className="h-3.5 w-3.5" /> Verifikasi kuitansi
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Clock3, title: "Respons CS", text: "Senin–Sabtu · 09.00–21.00 WIB" },
            { icon: Mail, title: "Email", text: "care@titipgo.id" },
            { icon: ShieldCheck, title: "Escrow", text: "Dana ditahan sampai barang terverifikasi" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-2 rounded-xl border border-line bg-card p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <item.icon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[9.5px] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[8.5px] text-ink-faint">{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-5">
          {FAQ_GROUPS.map((group) => (
            <section key={group.title}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <group.icon className="h-3.5 w-3.5" />
                </span>
                <h2 className="text-[13px] font-extrabold text-ink">{group.title}</h2>
              </div>
              <div className="mt-2 space-y-1.5">
                {group.items.map((item) => (
                  <details key={item.q} className="group rounded-xl border border-line bg-card px-3.5 py-2.5 open:border-brand/30">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10.5px] font-bold text-ink-soft">
                      {item.q}
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted transition group-open:rotate-180" />
                    </summary>
                    <p className="mt-2 border-t border-dashed border-line pt-2 text-[9.5px] leading-relaxed text-ink-faint">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-card p-4 shadow-card sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-extrabold text-ink">Masih butuh bantuan spesifik?</p>
            <p className="mt-0.5 text-[9px] text-ink-faint">Sertakan kode order agar CS bisa mengecek lebih cepat.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/orders" className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-[9px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
              Buka pesanan saya <ArrowRight className="h-3 w-3" />
            </Link>
            <a
              href="https://wa.me/628110001111"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-[9px] font-bold text-white"
            >
              <MessageCircle className="h-3 w-3" /> WhatsApp CS
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
