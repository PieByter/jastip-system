import Link from "next/link";
import { ArrowLeft, Compass, Home, Search } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[62vh] w-full max-w-xl flex-col items-center justify-center px-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="h-7 w-7" />
        </span>
        <p className="mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-brand">404 · Halaman tidak ditemukan</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">Sepertinya kamu nyasar di luar rute trip</h1>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-faint">
          Halaman yang kamu cari mungkin sudah dipindahkan, link sudah kedaluwarsa, atau barang/trip sudah tidak
          tersedia. Coba kembali ke etalase atau cari titipan lain.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-[10.5px] font-bold text-white">
            <Home className="h-3.5 w-3.5" /> Ke Etalase
          </Link>
          <Link href="/trips" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2.5 text-[10.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
            <Search className="h-3.5 w-3.5" /> Lihat Trip Aktif
          </Link>
          <Link href="/orders" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2.5 text-[10.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Pesanan Saya
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
