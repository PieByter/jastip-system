"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Boxes,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  Package,
  ReceiptText,
  RefreshCcw,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatIDR } from "@/lib/format";
import { Avatar, cn } from "@/components/ui";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_GROUPS = [
  {
    label: "Trip & Belanja",
    items: [
      { href: "/admin", label: "Matriks Belanja", icon: LayoutDashboard, exact: true, badge: "payments" as const },
      { href: "/admin/items", label: "Katalog Item", icon: Package, exact: false, badge: null },
      { href: "/admin/trips", label: "Trip & Batch", icon: Boxes, exact: false, badge: null },
    ],
  },
  {
    label: "Fulfillment & Keuangan",
    items: [
      { href: "/admin/orders", label: "Order & Resi", icon: ReceiptText, exact: false, badge: null },
      { href: "/admin/requests", label: "Klaim & Refund", icon: ShieldCheck, exact: false, badge: "requests" as const },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText, exact: false, badge: null },
    ],
  },
  {
    label: "Sistem",
    items: [{ href: "/admin/settings", label: "Pengaturan", icon: Settings2, exact: false, badge: null }],
  },
] as const;

const MOBILE_NAV = [
  { href: "/admin", label: "Matriks" },
  { href: "/admin/items", label: "Katalog" },
  { href: "/admin/trips", label: "Trip" },
  { href: "/admin/orders", label: "Order" },
  { href: "/admin/requests", label: "Klaim" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/settings", label: "Setelan" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { state, notify, resetDemo } = useJastip();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const admin = state.users.find((entry) => entry.role === "admin") ?? state.users[0];
  const trip = state.trips.find((entry) => entry.isFeatured) ?? state.trips[0];
  const paymentCount = state.orders.reduce(
    (count, order) => count + order.payments.filter((payment) => payment.status === "submitted").length,
    0,
  );
  const requestCount = state.orders.reduce(
    (count, order) => count + order.requests.filter((request) => request.status === "open").length,
    0,
  );

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const badgeValue = (badge: "payments" | "requests" | null) =>
    badge === "payments" ? paymentCount : badge === "requests" ? requestCount : 0;

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    router.push(query.trim() ? `/admin/orders?q=${encodeURIComponent(query.trim())}` : "/admin/orders");
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <aside className="print-hide fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-line bg-card lg:flex">
        <div className="flex h-[72px] items-center gap-1 border-b border-line px-5">
          <Logo compact />
          <span className="mt-3 rounded bg-brand-soft px-1 py-0.5 text-[7px] font-black uppercase tracking-wider text-brand">
            Ops
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-2 px-2 text-[8.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                {group.label}
              </p>
              <nav className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(item.href, item.exact);
                  const count = badgeValue(item.badge);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[11.5px] font-semibold transition",
                        active ? "bg-brand text-white shadow-sm" : "text-ink-soft hover:bg-surface-low hover:text-ink",
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[8px] font-bold",
                            active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-700",
                          )}
                        >
                          {count}
                        </span>
                      )}
                      {active && <ChevronRight className="h-3.5 w-3.5" />}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
          <div className="mt-2 rounded-xl border border-dashed border-line bg-surface-low/60 p-3">
            <p className="text-[8.5px] font-bold uppercase tracking-wider text-ink-muted">Shortcut</p>
            <Link
              href="/admin/requests"
              className="mt-1.5 flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-soft hover:text-brand"
            >
              <ClipboardCheck className="h-3.5 w-3.5" /> Review klaim & pembatalan
            </Link>
            <Link
              href="/admin/settings"
              className="mt-1 flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-soft hover:text-brand"
            >
              <Wallet className="h-3.5 w-3.5" /> Fee & jendela klaim
            </Link>
          </div>
        </div>
        <div className="border-t border-line px-3 py-3">
          <div className="rounded-xl border border-line bg-surface-low/70 p-3">
            <div className="flex items-center justify-between text-[9px]">
              <span className="font-semibold text-ink-faint">Sisa Bobot Koper</span>
              <span className="tnum font-bold text-ink">
                {(trip.capacityKg - trip.usedKg).toFixed(1)} / {trip.capacityKg} kg
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-card">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${Math.round((trip.usedKg / trip.capacityKg) * 100)}%` }}
              />
            </div>
          </div>
          <Link
            href="/"
            className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-2 text-[10.5px] font-semibold text-ink-soft hover:bg-surface-low hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Etalase
          </Link>
          <div className="mt-1 flex items-center justify-between px-2 text-[8.5px] text-ink-muted">
            <span>Demo Ops Console</span>
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 font-semibold text-ink-faint hover:text-rose-600"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[250px]">
        <header className="print-hide sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-line bg-card/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <Logo compact />
            <Link href="/" className="rounded-lg bg-surface-mid px-2 py-1 text-[9px] font-bold text-ink-soft">
              Etalase
            </Link>
          </div>
          <div className="hidden flex-1 items-center gap-3 lg:flex">
            <form onSubmit={submitSearch} className="flex w-full max-w-[300px] items-center gap-2 rounded-xl bg-surface-mid/80 px-3 py-2">
              <Search className="h-4 w-4 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari order, buyer, kode nota..."
                className="w-full bg-transparent text-[11px] outline-none placeholder:text-ink-muted"
              />
              <kbd className="hidden rounded border border-line bg-card px-1 text-[8px] font-semibold text-ink-muted xl:block">
                ↵
              </kbd>
            </form>
            <span className="rounded-lg bg-brand-soft px-3 py-1.5 text-[9.5px] font-bold text-brand">
              {trip.city} · {trip.batch} (Live)
            </span>
            <span className="hidden items-center gap-1 text-[9.5px] font-semibold text-ink-faint xl:flex">
              <RefreshCcw className="h-3 w-3 text-brand" /> 1 {trip.fxCurrency} = {formatIDR(trip.fxRate)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" />
            <button
              type="button"
              onClick={() => {
                if (paymentCount === 0 && requestCount === 0) {
                  notify("Tidak ada notifikasi baru.");
                  return;
                }
                router.push(paymentCount > 0 ? "/admin" : "/admin/requests");
              }}
              className="relative flex h-8 w-8 items-center justify-center rounded-full text-ink-faint hover:bg-surface-mid"
              aria-label="Notifikasi"
            >
              <Bell className="h-4 w-4" />
              {paymentCount + requestCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-0.5 text-[7px] font-bold text-white">
                  {paymentCount + requestCount}
                </span>
              )}
            </button>
            <div className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-2.5">
              <Avatar name={admin?.name ?? "Nadya Pratiwi"} tone="from-amber-500 to-orange-700" size="sm" />
              <div className="hidden text-left sm:block">
                <p className="text-[10px] font-bold leading-tight text-ink">{admin?.name ?? "Nadya Pratiwi"}</p>
                <p className="text-[7.5px] font-bold uppercase tracking-wider text-amber-600">Lead Shopper</p>
              </div>
            </div>
          </div>
        </header>

        <nav className="no-scrollbar print-hide flex items-center gap-1 overflow-x-auto border-b border-line bg-card px-4 py-2 lg:hidden">
          {MOBILE_NAV.map((item) => {
            const active = isActive(item.href, item.href === "/admin");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-1.5 text-[10px] font-semibold",
                  active ? "bg-brand text-white" : "text-ink-soft",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="px-4 py-5 sm:px-6 lg:px-7">
          {children}
          <div className="print-hide mt-4 flex flex-col items-center justify-between gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-[8.5px] text-ink-muted sm:flex-row">
            <p>TitipGo Ops Console · data demo disimpan di browser</p>
            <p className="inline-flex items-center gap-1 text-brand">
              <ShieldCheck className="h-3 w-3" /> Audit log aktif untuk aksi admin
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
