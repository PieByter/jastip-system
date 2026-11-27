"use client";

import { useMemo, useState } from "react";
import { FileClock, Search, ShieldCheck, Activity, UserRound } from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatDateTime } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminPageHeader, AdminStat, selectInlineClass } from "@/components/admin/admin-ui";
import { cn } from "@/components/ui";

const ENTITY_LABEL: Record<string, string> = {
  item: "Item",
  trip: "Trip",
  order: "Order",
  payment: "Pembayaran",
  shipping: "Pengiriman",
  request: "Request",
  refund: "Refund",
  settings: "Settings",
  system: "System",
};

const ACTION_LABEL: Record<string, string> = {
  "payment.confirm": "Konfirmasi pembayaran",
  "payment.reject": "Tolak pembayaran",
  "shipping.confirm": "Konfirmasi ongkir",
  "shipping.reject": "Tolak ongkir",
  "shipping.cost": "Input ongkir",
  "shipping.shipped": "Serah ke kurir",
  "shipping.delivered": "Tandai diterima",
  "fulfillment.update": "Checklist belanja",
  "fulfillment.actual": "Qty & harga aktual",
  "fulfillment.allocate": "Alokasi FIFO",
  "order.status": "Ubah status order",
  "order.bulk_status": "Bulk status order",
  "receipt.revoke": "Cabut tautan kuitansi",
  "order.expired": "Order expired",
  "order.auto_complete": "Auto-complete",
  "trip.in_transit": "Trip in transit",
  "trip.create": "Buat trip",
  "trip.update": "Edit trip",
  "item.create": "Tambah item",
  "item.update": "Edit item",
  "item.toggle": "Toggle item",
  "item.bulk_update": "Bulk update item",
  "item.duplicate": "Duplikasi item",
  "item.delete": "Hapus item",
  "request.approve": "Setujui request",
  "request.reject": "Tolak request",
  "refund.execute": "Eksekusi refund",
  "settings.update": "Update settings",
};

export default function AdminAuditPage() {
  const { state } = useJastip();
  const [query, setQuery] = useState("");
  const [entity, setEntity] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const logs = useMemo(() => {
    return state.auditLogs.filter((log) => {
      if (entity !== "all" && log.entity !== entity) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return [log.summary, log.actorName, log.action, log.entityId].some((value) =>
        value.toLowerCase().includes(q),
      );
    });
  }, [state.auditLogs, entity, query]);

  const today = state.auditLogs.filter((log) => new Date(log.createdAt).toDateString() === new Date().toDateString()).length;
  const admins = new Set(state.auditLogs.filter((log) => log.actorName !== "System Otomatis").map((log) => log.actorName)).size;
  const systemCount = state.auditLogs.filter((log) => log.actorName === "System Otomatis").length;

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Kepatuhan"
        title="Audit Log"
        description="Jejak semua aksi admin dan job otomatis: verifikasi pembayaran, checklist belanja, ongkir, refund, katalog, dan perubahan pengaturan."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[9px] font-semibold text-ink-soft">
            <ShieldCheck className="h-3 w-3 text-brand" /> Append-only di produksi
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStat label="Total entri" value={String(state.auditLogs.length)} note="aksi admin + sistem" icon={FileClock} />
        <AdminStat label="Hari ini" value={String(today)} note="berdasarkan waktu lokal" icon={Activity} />
        <AdminStat label="Aktor admin" value={String(admins)} note="unik, exclude system" icon={UserRound} />
        <AdminStat label="Aksi otomatis" value={String(systemCount)} note="expiry & auto-complete" icon={ShieldCheck} />
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-surface-mid px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari aksi, aktor, referensi..."
                className="w-48 bg-transparent text-[10px] outline-none placeholder:text-ink-muted"
              />
            </div>
            <select value={entity} onChange={(event) => setEntity(event.target.value)} className={`${selectInlineClass} w-auto`}>
              <option value="all">Semua entitas</option>
              {Object.entries(ENTITY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <p className="text-[8.5px] text-ink-faint">{logs.length} entri ditampilkan</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-line bg-surface-low/70 text-[8px] uppercase tracking-wider text-ink-muted">
                <th className="w-[140px] px-3 py-2.5 font-bold">Waktu</th>
                <th className="w-[160px] px-2 py-2.5 font-bold">Aktor</th>
                <th className="w-[160px] px-2 py-2.5 font-bold">Aksi</th>
                <th className="w-[110px] px-2 py-2.5 font-bold">Entitas</th>
                <th className="px-2 py-2.5 font-bold">Ringkasan</th>
                <th className="w-[60px] px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <p className="text-[11px] font-bold text-ink">Belum ada audit log yang cocok</p>
                    <p className="mt-1 text-[9px] text-ink-faint">Coba ubah filter atau lakukan aksi admin terlebih dahulu.</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-line/70 align-top transition hover:bg-surface-low/60">
                    <td className="px-3 py-2.5 text-[8.5px] text-ink-muted">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-full text-[7px] font-bold text-white",
                            log.actorName === "System Otomatis" ? "bg-slate-500" : "bg-gradient-to-br from-amber-500 to-orange-700",
                          )}
                        >
                          {log.actorName === "System Otomatis" ? "SYS" : log.actorName.split(" ").map((part) => part[0]).slice(0, 2).join("")}
                        </span>
                        <span className="text-[9px] font-semibold text-ink">{log.actorName}</span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="rounded-full bg-surface-mid px-1.5 py-0.5 text-[7.5px] font-bold text-ink-soft">
                        {ACTION_LABEL[log.action] ?? log.action}
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <p className="text-[8.5px] font-semibold text-ink">{ENTITY_LABEL[log.entity] ?? log.entity}</p>
                      <p className="tnum mt-0.5 text-[7.5px] text-ink-muted">{log.entityId}</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <p className="text-[9px] leading-relaxed text-ink-soft">{log.summary}</p>
                      {expanded === log.id && log.diff && (
                        <pre className="mt-1.5 max-w-xl overflow-x-auto rounded-lg bg-slate-900 px-2.5 py-2 text-[7.5px] leading-relaxed text-slate-200">
                          {JSON.stringify(log.diff, null, 2)}
                        </pre>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {log.diff && (
                        <button
                          type="button"
                          onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                          className="rounded-lg border border-line px-2 py-1 text-[7.5px] font-bold text-ink-faint hover:border-brand/40 hover:text-brand"
                        >
                          {expanded === log.id ? "Tutup" : "Diff"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-card px-4 py-3 text-[8.5px] leading-relaxed text-ink-faint">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
        Di produksi, audit log bersifat append-only dengan aktor dari sesi server, bukan dari input client. Aksi
        sensitif seperti konfirmasi pembayaran dan akses bukti transfer wajib tercatat.
      </div>
    </AdminShell>
  );
}
