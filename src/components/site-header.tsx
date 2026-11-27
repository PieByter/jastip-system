"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  CircleDollarSign,
  LayoutGrid,
  LogOut,
  Menu,
  Plane,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  TicketCheck,
  Timer,
  UserRound,
  X,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { activeOrderCount } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { Logo } from "./logo";
import { Avatar, cn } from "./ui";
import { Countdown } from "./countdown";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/", label: "Etalase Jastip", icon: LayoutGrid },
  { href: "/trips", label: "Trip Aktif", icon: Plane },
  { href: "/orders", label: "Tracking Pesanan", icon: TicketCheck },
  { href: "/admin", label: "Admin Hub", icon: ShieldCheck },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, user, cartCount, setCartOpen, openAuth, signOut, resetDemo } = useJastip();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const featured = state.trips.find((trip) => trip.isFeatured) ?? state.trips[0];
  const orderCount = activeOrderCount(state, state.currentUserId);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}#katalog` : "/#katalog");
    setMobileOpen(false);
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

  return (
    <>
      <div className="bg-amber-50/80">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-2 px-4 py-2 text-[11px] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-amber-900/80">
            <Timer className="h-3.5 w-3.5 text-amber-600" />
            <p>
              <span className="font-bold text-amber-900">Tokyo Year-End Rush:</span> Cutoff titipan{" "}
              {featured ? formatDate(featured.orderCutoffAt) : "10 Des 2026"}, 23:59 WIB. Sisa kuota bagasi{" "}
              {featured ? `${(featured.capacityKg - featured.usedKg).toFixed(1)} kg` : "6,5 kg"}.
            </p>
          </div>
          <div className="flex items-center gap-3 text-ink-faint">
            <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
              <CircleDollarSign className="h-3.5 w-3.5" /> Kurs trip: ¥1 = Rp{featured?.fxRate ?? 108}
            </span>
            <span className="hidden h-3 w-px bg-amber-200 sm:block" />
            <span className="hidden sm:inline">Escrow · bebas PPN tambahan</span>
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-line/80 bg-card/92 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-7">
            <Logo />
            <nav className="hidden items-center gap-1 xl:flex">
              {NAV.map((entry) => {
                const active = isActive(entry.href);
                return (
                  <Link
                    key={entry.href}
                    href={entry.href}
                    className={cn(
                      "rounded-lg px-3 py-2 text-[12.5px] font-semibold transition",
                      active
                        ? "bg-brand-soft text-brand"
                        : "text-ink-soft hover:bg-surface-low hover:text-ink",
                    )}
                  >
                    {entry.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden flex-1 items-center justify-end gap-2.5 lg:flex">
            <form onSubmit={submitSearch} className="flex w-full max-w-[230px] items-center gap-2 rounded-xl bg-surface-mid/80 px-3 py-2 ring-1 ring-transparent transition focus-within:bg-card focus-within:ring-brand/30">
              <Search className="h-4 w-4 shrink-0 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari barang, brand, atau kota..."
                className="w-full bg-transparent text-[11.5px] outline-none placeholder:text-ink-muted"
              />
              <kbd className="hidden rounded border border-line bg-card px-1 text-[9px] font-semibold text-ink-muted 2xl:block">⌘K</kbd>
            </form>
            {featured && (
              <div
                title={`${featured.title} cutoff ${formatDate(featured.orderCutoffAt)}`}
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1.5 xl:flex"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                <span className="hidden text-[9px] font-semibold text-amber-800 2xl:block">Tokyo Dec Batch</span>
                <Countdown target={featured.orderCutoffAt} variant="compact" className="text-[9px] text-amber-900" />
              </div>
            )}
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-mid hover:text-ink"
              aria-label="Buka keranjang"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
            <div className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-surface-mid"
                >
                  <Avatar name={user.name} tone={user.avatarTone} size="sm" />
                  <span className="hidden text-left xl:block">
                    <span className="block max-w-[110px] truncate text-[11px] font-bold leading-tight text-ink">{user.name}</span>
                    <span className="mt-0.5 block w-fit rounded bg-brand-soft px-1 text-[8px] font-bold uppercase tracking-wider text-brand">
                      {user.role === "admin" ? "Admin Hub" : "Buyer"}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAuth}
                  className="flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-deep"
                >
                  <UserRound className="h-3.5 w-3.5" /> Masuk
                </button>
              )}

              {menuOpen && user && (
                <>
                  <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-xl border border-line bg-card p-1.5 shadow-float">
                    <div className="flex items-center gap-2.5 rounded-lg bg-surface-low px-3 py-2.5">
                      <Avatar name={user.name} tone={user.avatarTone} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                        <p className="truncate text-[10px] text-ink-faint">{user.email}</p>
                      </div>
                    </div>
                    <Link href="/orders" onClick={() => setMenuOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-soft hover:bg-surface-low">
                      <TicketCheck className="h-4 w-4" /> Pesanan Saya
                      <span className="ml-auto rounded-full bg-brand-soft px-1.5 py-0.5 text-[9px] font-bold text-brand">{orderCount}</span>
                    </Link>
                    <Link href="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-soft hover:bg-surface-low">
                      <UserRound className="h-4 w-4" /> Akun &amp; Alamat
                    </Link>
                    <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-soft hover:bg-surface-low">
                      <ShieldCheck className="h-4 w-4" /> Buka Admin Hub
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemo();
                        setMenuOpen(false);
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink-soft hover:bg-surface-low"
                    >
                      <RotateCcw className="h-4 w-4" /> Reset Data Demo
                    </button>
                    <div className="my-1 h-px bg-line" />
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Keluar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <ThemeToggle size="sm" />
            <button type="button" onClick={() => setCartOpen(true)} className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink-soft" aria-label="Keranjang">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">{cartCount}</span>
              )}
            </button>
            {user ? (
              <button type="button" onClick={() => setMobileOpen((open) => !open)} className="flex h-9 w-9 items-center justify-center rounded-full" aria-label="Menu">
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            ) : (
              <button type="button" onClick={openAuth} className="rounded-lg bg-brand px-3 py-1.5 text-[11px] font-bold text-white">
                Masuk
              </button>
            )}
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-line bg-card px-4 py-3 lg:hidden">
            <form onSubmit={submitSearch} className="mb-3 flex items-center gap-2 rounded-xl bg-surface-mid px-3 py-2">
              <Search className="h-4 w-4 text-ink-muted" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari barang atau brand..." className="w-full bg-transparent text-xs outline-none" />
            </form>
            <div className="grid grid-cols-2 gap-1.5">
              {NAV.map((entry) => (
                <Link
                  key={entry.href}
                  href={entry.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold text-ink-soft hover:bg-surface-low"
                >
                  <entry.icon className="h-4 w-4 text-brand" /> {entry.label}
                </Link>
              ))}
              <Link href="/account" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold text-ink-soft hover:bg-surface-low">
                <UserRound className="h-4 w-4 text-brand" /> Akun &amp; Alamat
              </Link>
            </div>
            {user && (
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <div className="flex items-center gap-2">
                  <Avatar name={user.name} tone={user.avatarTone} size="sm" />
                  <span className="text-xs font-bold">{user.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileOpen(false);
                  }}
                  className="text-[11px] font-semibold text-rose-600"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        )}

        <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-line/60 px-4 py-2 lg:hidden">
          {NAV.map((entry) => (
            <Link
              key={entry.href}
              href={entry.href}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold",
                isActive(entry.href) ? "bg-brand-soft text-brand" : "text-ink-soft",
              )}
            >
              {entry.label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
