"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Check,
  Home,
  LogOut,
  Mail,
  MapPin,
  PackageCheck,
  Pencil,
  Phone,
  ReceiptText,
  Save,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { useJastip, ordersForUser } from "@/lib/store";
import { formatIDR } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, cn } from "@/components/ui";
import type { Address } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const { state, user, hydrated, openAuth, signOut, updateProfile, saveAddress, notify } = useJastip();
  const [profile, setProfile] = useState({ name: "", phone: "" });
  const [address, setAddress] = useState<Address | null>(null);
  const [editing, setEditing] = useState(false);
  const [notifWa, setNotifWa] = useState(true);
  const [notifEmail, setNotifEmail] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({ name: user.name, phone: user.phone });
    setAddress(state.addresses[user.id] ?? null);
  }, [user, state.addresses]);

  const orders = ordersForUser(state, state.currentUserId);
  const activeOrders = orders.filter((order) => !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status)).length;
  const completedOrders = orders.filter((order) => order.status === "COMPLETED").length;
  const totalPaid = orders
    .flatMap((order) => order.payments.filter((payment) => payment.status === "confirmed"))
    .reduce((sum, payment) => sum + payment.amount, 0);

  if (hydrated && !user) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto flex min-h-[62vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <UserRound className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-ink">Masuk untuk membuka akun</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-faint">
            Kelola profil, alamat pengiriman, preferensi notifikasi, dan riwayat pesanan.
          </p>
          <button type="button" onClick={openAuth} className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">
            Masuk / Daftar
          </button>
        </main>
        <SiteFooter />
      </>
    );
  }

  if (!user) return null;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted">Akun</p>
            <h1 className="mt-0.5 text-[24px] font-extrabold tracking-[-0.03em] text-ink">Akun &amp; Alamat</h1>
            <p className="mt-1 text-[11px] text-ink-faint">Kelola profil, alamat utama, preferensi, dan keamanan sesi demo.</p>
          </div>
          <Link href="/orders" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-[10.5px] font-bold text-white">
            <PackageCheck className="h-3.5 w-3.5" /> Pesanan Saya <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="space-y-3">
            <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center gap-3">
                <Avatar name={user.name} tone={user.avatarTone} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-extrabold text-ink">{user.name}</p>
                  <p className="truncate text-[9px] text-ink-faint">{user.email}</p>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-soft px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-brand">
                    <Check className="h-2.5 w-2.5" /> Email terverifikasi
                  </span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[8.5px]">
                <div className="rounded-lg bg-surface-low px-2 py-1.5">
                  <p className="text-ink-muted">Order aktif</p>
                  <p className="tnum mt-0.5 text-[12px] font-extrabold text-ink">{activeOrders}</p>
                </div>
                <div className="rounded-lg bg-surface-low px-2 py-1.5">
                  <p className="text-ink-muted">Selesai</p>
                  <p className="tnum mt-0.5 text-[12px] font-extrabold text-ink">{completedOrders}</p>
                </div>
              </div>
            </div>

            <nav className="space-y-1 rounded-2xl border border-line bg-card p-2 shadow-card">
              {[
                { icon: UserRound, label: "Profil", href: "#profil" },
                { icon: MapPin, label: "Alamat", href: "#alamat" },
                { icon: Bell, label: "Preferensi", href: "#preferensi" },
                { icon: ShieldCheck, label: "Keamanan", href: "#keamanan" },
              ].map((item) => (
                <a key={item.label} href={item.href} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[10px] font-semibold text-ink-soft hover:bg-surface-low hover:text-ink">
                  <item.icon className="h-3.5 w-3.5 text-brand" /> {item.label}
                </a>
              ))}
            </nav>

            <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Total pembayaran</p>
              <p className="tnum mt-1 text-[16px] font-extrabold text-brand">{formatIDR(totalPaid)}</p>
              <p className="mt-0.5 text-[8px] text-ink-muted">Termasuk pembayaran escrow yang terkonfirmasi.</p>
            </div>
          </aside>

          <div className="space-y-4">
            <section id="profil" className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                    <UserRound className="h-4 w-4 text-brand" /> Profil
                  </h2>
                  <p className="mt-0.5 text-[9px] text-ink-faint">Nama dan nomor dipakai untuk komunikasi pengiriman.</p>
                </div>
                <span className="rounded-full bg-surface-low px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-ink-muted">Buyer</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <label className="text-[9px] font-bold text-ink">
                  Nama lengkap
                  <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none focus:border-brand" />
                </label>
                <label className="text-[9px] font-bold text-ink">
                  Nomor WhatsApp
                  <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none focus:border-brand" />
                </label>
                <label className="text-[9px] font-bold text-ink">
                  Email
                  <div className="mt-1 flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-low px-2.5 text-[10px] text-ink-faint">
                    <Mail className="h-3.5 w-3.5" /> {user.email}
                  </div>
                </label>
                <label className="text-[9px] font-bold text-ink">
                  Role
                  <div className="mt-1 flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-low px-2.5 text-[10px] text-ink-faint">
                    <ShieldCheck className="h-3.5 w-3.5" /> Buyer
                  </div>
                </label>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!profile.name.trim() || !profile.phone.trim()) {
                      notify("Nama dan nomor WhatsApp wajib diisi.");
                      return;
                    }
                    updateProfile(profile);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-[9.5px] font-bold text-white"
                >
                  <Save className="h-3 w-3" /> Simpan Profil
                </button>
              </div>
            </section>

            <section id="alamat" className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                    <MapPin className="h-4 w-4 text-brand" /> Alamat Utama
                  </h2>
                  <p className="mt-0.5 text-[9px] text-ink-faint">Snapshot alamat disimpan saat checkout; edit di sini tidak mengubah order lama.</p>
                </div>
                <button type="button" onClick={() => setEditing((open) => !open)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[8.5px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                  <Pencil className="h-3 w-3" /> {editing ? "Tutup" : "Edit"}
                </button>
              </div>

              {address && !editing ? (
                <div className="mt-3 rounded-xl bg-surface-low p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11px] font-bold text-ink">{address.recipient}</p>
                    <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-brand">Penerima utama</span>
                    <span className="text-[9px] text-ink-faint">{address.phone}</span>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-ink-soft">
                    {address.line}, {address.city}, {address.province} {address.postalCode}
                  </p>
                  <p className="mt-1 text-[8.5px] text-ink-muted">Label: {address.label}</p>
                </div>
              ) : (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {[
                    ["recipient", "Nama penerima"],
                    ["phone", "Nomor WhatsApp"],
                    ["line", "Alamat lengkap"],
                    ["city", "Kota / Kecamatan"],
                    ["province", "Provinsi"],
                    ["postalCode", "Kode pos"],
                    ["label", "Label alamat"],
                  ].map(([key, label]) => (
                    <label key={key} className={cn("text-[9px] font-bold text-ink", key === "line" && "sm:col-span-2")}>
                      {label}
                      <input
                        value={(address?.[key as keyof Address] as string) ?? ""}
                        onChange={(event) =>
                          setAddress((current) => (current ? { ...current, [key]: event.target.value } : current))
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] outline-none focus:border-brand"
                      />
                    </label>
                  ))}
                </div>
              )}
              {editing && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!address?.recipient.trim() || !address.line.trim()) {
                        notify("Nama penerima dan alamat wajib diisi.");
                        return;
                      }
                      saveAddress(address);
                      setEditing(false);
                      notify("Alamat utama disimpan.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-[9.5px] font-bold text-white"
                  >
                    <Save className="h-3 w-3" /> Simpan Alamat
                  </button>
                </div>
              )}
            </section>

            <section id="preferensi" className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                <Bell className="h-4 w-4 text-brand" /> Preferensi
              </h2>
              <div className="mt-3 space-y-2">
                <label className="flex items-center justify-between rounded-xl bg-surface-low px-3 py-2.5">
                  <span className="flex items-center gap-2 text-[10px] font-semibold text-ink-soft"><Phone className="h-3.5 w-3.5 text-brand" /> Notifikasi WhatsApp untuk update order</span>
                  <input type="checkbox" checked={notifWa} onChange={(event) => setNotifWa(event.target.checked)} className="h-4 w-4 accent-teal-700" />
                </label>
                <label className="flex items-center justify-between rounded-xl bg-surface-low px-3 py-2.5">
                  <span className="flex items-center gap-2 text-[10px] font-semibold text-ink-soft"><Mail className="h-3.5 w-3.5 text-brand" /> Email untuk kuitansi &amp; pengingat</span>
                  <input type="checkbox" checked={notifEmail} onChange={(event) => setNotifEmail(event.target.checked)} className="h-4 w-4 accent-teal-700" />
                </label>
                <div className="flex items-center justify-between rounded-xl bg-surface-low px-3 py-2.5">
                  <div>
                    <p className="text-[10px] font-semibold text-ink-soft">Mode tampilan</p>
                    <p className="text-[8px] text-ink-muted">Ikuti preferensi sistem saat pertama kali dibuka.</p>
                  </div>
                  <ThemeToggle />
                </div>
              </div>
              <p className="mt-2 text-[8px] leading-relaxed text-ink-muted">
                Pada demo, preferensi hanya tersimpan di sesi ini. Pengiriman notifikasi aktual akan memakai WhatsApp/email API.
              </p>
            </section>

            <section id="keamanan" className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
                <ShieldCheck className="h-4 w-4 text-brand" /> Keamanan &amp; Sesi
              </h2>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-low px-3 py-2.5">
                <div>
                  <p className="text-[10px] font-semibold text-ink-soft">Email terverifikasi</p>
                  <p className="text-[8px] text-ink-muted">Demo auth; verifikasi email &amp; Google OAuth menyusul di Supabase Auth.</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[8px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" /> Aktif
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/orders" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[9px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                  <ReceiptText className="h-3.5 w-3.5" /> Riwayat pesanan
                </Link>
                <Link href="/faq" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[9px] font-bold text-ink-soft hover:border-brand/40 hover:text-brand">
                  <Wallet className="h-3.5 w-3.5" /> Pusat bantuan
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    router.push("/");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[9px] font-bold text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" /> Keluar dari akun
                </button>
              </div>
            </section>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[8.5px] text-ink-muted">
          <Home className="h-3 w-3" /> Alamat dan profil dipakai saat checkout berikutnya.
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
