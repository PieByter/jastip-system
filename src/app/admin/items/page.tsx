"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Archive,
  Check,
  Copy,
  Edit3,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useJastip } from "@/lib/store";
import { formatForeign, formatIDR } from "@/lib/format";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminButton, AdminField, AdminPageHeader, AdminStat, inputClass, selectInlineClass, selectClass } from "@/components/admin/admin-ui";
import { Modal, cn } from "@/components/ui";
import type { Currency, Item, ItemDraft, ItemVariant } from "@/lib/types";

const IMAGE_OPTIONS = [
  "/products/fino.jpg",
  "/products/tote.jpg",
  "/products/banana.jpg",
  "/products/tamburins.jpg",
  "/products/melano.jpg",
  "/products/afteryou.jpg",
  "/products/starbucks.jpg",
];

const emptyVariant = (): ItemVariant => ({
  id: `var-${Math.random().toString(36).slice(2, 8)}`,
  label: "Standar",
  quota: 10,
  sold: 0,
});

const emptyDraft = (tripId: string, currency: Currency): ItemDraft => ({
  name: "",
  brand: "",
  description: "",
  category: "",
  store: "",
  tripId,
  currency,
  priceForeign: 1000,
  priceIdr: 100000,
  feePct: 10,
  quota: 10,
  weightKg: 0.2,
  image: IMAGE_OPTIONS[0],
  images: [IMAGE_OPTIONS[0]],
  isActive: true,
  variants: [emptyVariant()],
});

export default function AdminItemsPage() {
  const { state, createItem, updateItem, toggleItemActive, duplicateItem, softDeleteItem, bulkUpdateItems, notify } = useJastip();
  const activeTrips = state.trips.filter((trip) => trip.status !== "completed");
  const [query, setQuery] = useState("");
  const [tripFilter, setTripFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [bulkOpen, setBulkOpen] = useState<null | "trip" | "quota">(null);
  const [bulkTrip, setBulkTrip] = useState("trp-tyo");
  const [bulkQuota, setBulkQuota] = useState("20");

  const items = state.items.filter((item) => !item.deletedAt);
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (tripFilter !== "all" && item.tripId !== tripFilter) return false;
      if (statusFilter === "active" && !item.isActive) return false;
      if (statusFilter === "inactive" && item.isActive) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return [item.name, item.brand, item.store, item.category, item.city].some((value) =>
          value.toLowerCase().includes(q),
        );
      }
      return true;
    });
  }, [items, tripFilter, statusFilter, query]);

  const activeCount = items.filter((item) => item.isActive).length;
  const inactiveCount = items.length - activeCount;
  const lowStock = items.filter((item) => item.quota - item.sold <= 3 && item.quota > item.sold).length;
  const catalogValue = items.reduce((sum, item) => sum + item.priceIdr * Math.max(0, item.quota - item.sold), 0);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item: Item) => {
    setEditing(item);
    setFormOpen(true);
  };

  const toggleSelected = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  };

  const allSelected = filtered.length > 0 && filtered.every((item) => selected.includes(item.id));

  const runBulk = (patch: Partial<Item>, message: string) => {
    if (!selected.length) return;
    bulkUpdateItems(selected, patch);
    setSelected([]);
    notify(message);
  };

  return (
    <AdminShell>
      <AdminPageHeader
        eyebrow="Katalog & Kuota"
        title="Katalog Item"
        description="CRUD item, varian, harga asal + kurs, kuota bagasi, dan publikasi ke etalase. Nonaktifkan item tanpa mengubah order historis."
        actions={
          <AdminButton onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Tambah Item
          </AdminButton>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <AdminStat label="Item aktif" value={String(activeCount)} note="tampil di etalase publik" icon={Package} />
        <AdminStat label="Draft / nonaktif" value={String(inactiveCount)} note="tidak tampil sampai diaktifkan" icon={Archive} />
        <AdminStat label="Kuota hampir habis" value={String(lowStock)} note="sisa ≤ 3 slot" tone="amber" icon={SlidersHorizontal} />
        <AdminStat label="Nilai katalog tersisa" value={formatIDR(catalogValue)} note="harga item × sisa kuota" icon={Check} />
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-surface-mid px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama, brand, toko..."
                className="w-44 bg-transparent text-[10px] outline-none placeholder:text-ink-muted"
              />
            </div>
            <select value={tripFilter} onChange={(event) => setTripFilter(event.target.value)} className={`${selectInlineClass} w-auto`}>
              <option value="all">Semua trip</option>
              {state.trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.flag} {trip.title}
                </option>
              ))}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${selectInlineClass} w-auto`}>
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          <p className="text-[9px] text-ink-faint">
            {filtered.length} dari {items.length} item · {state.trips.length} trip terdaftar
          </p>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-brand-soft/60 px-4 py-2.5">
            <span className="text-[9.5px] font-bold text-brand">{selected.length} item dipilih</span>
            <AdminButton size="sm" variant="secondary" onClick={() => runBulk({ isActive: true }, "Item dipilih diaktifkan.")}>
              <Check className="h-3 w-3" /> Aktifkan
            </AdminButton>
            <AdminButton size="sm" variant="secondary" onClick={() => runBulk({ isActive: false }, "Item dipilih dinonaktifkan.")}>
              <Archive className="h-3 w-3" /> Nonaktifkan
            </AdminButton>
            <AdminButton size="sm" variant="secondary" onClick={() => setBulkOpen("trip")}>
              Pindah trip
            </AdminButton>
            <AdminButton size="sm" variant="secondary" onClick={() => setBulkOpen("quota")}>
              Ubah kuota
            </AdminButton>
            <button type="button" onClick={() => setSelected([])} className="ml-auto inline-flex items-center gap-1 text-[9px] font-semibold text-ink-faint hover:text-ink">
              <X className="h-3 w-3" /> Bersihkan
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-line bg-surface-low/70 text-[8px] uppercase tracking-wider text-ink-muted">
                <th className="w-9 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() => setSelected(allSelected ? [] : filtered.map((item) => item.id))}
                    className="h-3.5 w-3.5 accent-teal-700"
                    aria-label="Pilih semua item"
                  />
                </th>
                <th className="px-2 py-2.5 font-bold">Item</th>
                <th className="w-[160px] px-2 py-2.5 font-bold">Trip</th>
                <th className="w-[130px] px-2 py-2.5 font-bold">Harga</th>
                <th className="w-[130px] px-2 py-2.5 font-bold">Kuota</th>
                <th className="w-[90px] px-2 py-2.5 font-bold">Status</th>
                <th className="w-[110px] px-2 py-2.5 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <p className="text-[11px] font-bold text-ink">Tidak ada item yang cocok</p>
                    <p className="mt-1 text-[9px] text-ink-faint">Ubah filter atau tambah item baru.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((item, index) => {
                  const trip = state.trips.find((entry) => entry.id === item.tripId);
                  const remaining = Math.max(0, item.quota - item.sold);
                  const pct = item.quota > 0 ? Math.round((item.sold / item.quota) * 100) : 100;
                  return (
                    <tr key={item.id} className={cn("border-b border-line/70 transition hover:bg-surface-low/60", index % 2 === 1 && "bg-surface-low/20")}>
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={selected.includes(item.id)}
                          onChange={() => toggleSelected(item.id)}
                          className="h-3.5 w-3.5 accent-teal-700"
                          aria-label={`Pilih ${item.name}`}
                        />
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-mid ring-1 ring-line">
                            <Image src={item.image} alt="" fill sizes="40px" className="object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-[10.5px] font-bold text-ink">{item.name}</p>
                            <p className="mt-0.5 text-[8px] text-ink-muted">
                              {item.brand} · {item.category} · {item.weightKg} kg
                            </p>
                            <p className="mt-0.5 text-[8px] text-ink-faint">{item.store}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="text-[9px] font-semibold text-ink">
                          {trip?.flag} {trip?.title ?? "Tanpa trip"}
                        </p>
                        <p className="mt-0.5 text-[8px] text-ink-muted">{trip?.batch} · {trip?.city}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <p className="tnum text-[10px] font-extrabold text-ink">{formatIDR(item.priceIdr)}</p>
                        <p className="tnum mt-0.5 text-[8px] text-ink-muted">{formatForeign(item.priceForeign, item.currency)}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center justify-between text-[8px]">
                          <span className={cn("font-bold", remaining === 0 ? "text-rose-600" : remaining <= 3 ? "text-amber-600" : "text-ink-soft")}>
                            {remaining === 0 ? "Habis" : `${remaining} sisa`}
                          </span>
                          <span className="tnum text-ink-muted">{item.sold}/{item.quota}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-mid">
                          <div className={cn("h-full rounded-full", remaining === 0 ? "bg-rose-400" : pct >= 80 ? "bg-amber-500" : "bg-brand")} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleItemActive(item.id)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[8px] font-bold",
                            item.isActive ? "bg-emerald-50 text-emerald-700" : "bg-surface-mid text-ink-faint",
                          )}
                        >
                          <span className={cn("h-1.5 w-1.5 rounded-full", item.isActive ? "bg-emerald-500" : "bg-slate-400")} />
                          {item.isActive ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-brand/40 hover:text-brand" aria-label="Edit item">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => duplicateItem(item.id)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-brand/40 hover:text-brand" aria-label="Duplikasi item">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus "${item.name}" dari katalog? Order historis tetap aman.`)) {
                                softDeleteItem(item.id);
                              }
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Hapus item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ItemFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        item={editing}
        trips={activeTrips}
        onSave={(draft) => {
          if (editing) {
            updateItem(editing.id, {
              name: draft.name,
              brand: draft.brand,
              description: draft.description,
              category: draft.category,
              store: draft.store,
              tripId: draft.tripId,
              currency: draft.currency,
              priceForeign: draft.priceForeign,
              priceIdr: draft.priceIdr,
              feePct: draft.feePct,
              quota: draft.quota,
              weightKg: draft.weightKg,
              image: draft.images?.[0] ?? draft.image,
              images: draft.images,
              badge: draft.badge,
              isActive: draft.isActive,
              variants: draft.variants,
            });
          } else {
            createItem(draft);
          }
          setFormOpen(false);
        }}
      />

      <Modal open={bulkOpen === "trip"} onClose={() => setBulkOpen(null)} className="sm:max-w-sm" labelledBy="bulk-trip-title">
        <div className="p-6 pt-10 sm:pt-7">
          <h2 id="bulk-trip-title" className="text-base font-extrabold text-ink">Pindahkan {selected.length} Item</h2>
          <p className="mt-1 text-[10px] text-ink-faint">Negara, kota, dan flag item akan mengikuti trip baru.</p>
          <AdminField label="Trip tujuan" className="mt-3">
            <select value={bulkTrip} onChange={(event) => setBulkTrip(event.target.value)} className={selectClass}>
              {state.trips.map((trip) => (
                <option key={trip.id} value={trip.id}>{trip.flag} {trip.title} · {trip.batch}</option>
              ))}
            </select>
          </AdminField>
          <div className="mt-4 flex gap-2">
            <AdminButton variant="secondary" className="flex-1" onClick={() => setBulkOpen(null)}>Batal</AdminButton>
            <AdminButton
              className="flex-1"
              onClick={() => {
                runBulk({ tripId: bulkTrip }, `${selected.length} item dipindahkan ke trip baru.`);
                setBulkOpen(null);
              }}
            >
              Pindahkan
            </AdminButton>
          </div>
        </div>
      </Modal>

      <Modal open={bulkOpen === "quota"} onClose={() => setBulkOpen(null)} className="sm:max-w-sm" labelledBy="bulk-quota-title">
        <div className="p-6 pt-10 sm:pt-7">
          <h2 id="bulk-quota-title" className="text-base font-extrabold text-ink">Ubah Kuota {selected.length} Item</h2>
          <p className="mt-1 text-[10px] text-ink-faint">Kuota tidak dapat lebih kecil dari jumlah yang sudah terjual.</p>
          <AdminField label="Kuota baru" className="mt-3">
            <input value={bulkQuota} onChange={(event) => setBulkQuota(event.target.value)} inputMode="numeric" className={inputClass} />
          </AdminField>
          <div className="mt-4 flex gap-2">
            <AdminButton variant="secondary" className="flex-1" onClick={() => setBulkOpen(null)}>Batal</AdminButton>
            <AdminButton
              className="flex-1"
              onClick={() => {
                const quota = Number(bulkQuota.replace(/[^\d]/g, "")) || 0;
                runBulk({ quota }, `Kuota ${selected.length} item diperbarui.`);
                setBulkOpen(null);
              }}
            >
              Simpan Kuota
            </AdminButton>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}

function ItemFormModal({
  open,
  onClose,
  item,
  trips,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  item: Item | null;
  trips: Array<{ id: string; title: string; batch: string; fxCurrency: Currency; city: string }>;
  onSave: (draft: ItemDraft) => void;
}) {
  const initialTrip = item?.tripId ?? trips[0]?.id ?? "trp-tyo";
  const initialCurrency = item?.currency ?? trips[0]?.fxCurrency ?? "JPY";
  const [draft, setDraft] = useState<ItemDraft>(() =>
    item
      ? {
          name: item.name,
          brand: item.brand,
          description: item.description,
          category: item.category,
          store: item.store,
          tripId: item.tripId,
          currency: item.currency,
          priceForeign: item.priceForeign,
          priceIdr: item.priceIdr,
          feePct: item.feePct,
          quota: item.quota,
          weightKg: item.weightKg,
          image: item.image,
          images: item.images?.length ? item.images : [item.image],
          badge: item.badge,
          isActive: item.isActive,
          slug: item.slug,
          variants: item.variants,
        }
      : emptyDraft(initialTrip, initialCurrency),
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDraft(
      item
        ? {
            name: item.name,
            brand: item.brand,
            description: item.description,
            category: item.category,
            store: item.store,
            tripId: item.tripId,
            currency: item.currency,
            priceForeign: item.priceForeign,
            priceIdr: item.priceIdr,
            feePct: item.feePct,
            quota: item.quota,
            weightKg: item.weightKg,
            image: item.image,
            images: item.images?.length ? item.images : [item.image],
            badge: item.badge,
            isActive: item.isActive,
            slug: item.slug,
            variants: item.variants,
          }
        : emptyDraft(initialTrip, initialCurrency),
    );
    setError("");
  }, [open, item, initialTrip, initialCurrency]);

  return (
    <Modal open={open} onClose={onClose} className="sm:max-w-3xl" labelledBy="item-form-title">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.name.trim() || !draft.store.trim()) {
            setError("Nama item dan official store wajib diisi.");
            return;
          }
          if (draft.priceIdr <= 0 || draft.priceForeign <= 0 || draft.quota <= 0) {
            setError("Harga dan kuota harus lebih dari 0.");
            return;
          }
          if (!draft.variants?.length) {
            setError("Minimal satu varian harus ada.");
            return;
          }
          setError("");
          onSave(draft);
        }}
        className="p-6 pt-10 sm:p-7 sm:pt-8"
      >
        <h2 id="item-form-title" className="text-base font-extrabold text-ink">
          {item ? "Edit Item" : "Tambah Item Baru"}
        </h2>
        <p className="mt-1 text-[10px] text-ink-faint">
          Perubahan harga/kuota tidak mengubah snapshot order yang sudah dibuat.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <AdminField label="Nama item" className="sm:col-span-2">
            <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={inputClass} placeholder="Contoh: Shiseido Fino Premium Touch Hair Mask 230g" />
          </AdminField>
          <AdminField label="Brand">
            <input value={draft.brand} onChange={(event) => setDraft({ ...draft, brand: event.target.value })} className={inputClass} />
          </AdminField>
          <AdminField label="Kategori">
            <input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className={inputClass} placeholder="Hair Care / Snack / Fashion" />
          </AdminField>
          <AdminField label="Official store">
            <input value={draft.store} onChange={(event) => setDraft({ ...draft, store: event.target.value })} className={inputClass} />
          </AdminField>
          <AdminField label="Trip">
            <select
              value={draft.tripId}
              onChange={(event) => {
                const trip = trips.find((entry) => entry.id === event.target.value);
                setDraft({ ...draft, tripId: event.target.value, currency: trip?.fxCurrency ?? draft.currency });
              }}
              className={selectClass}
            >
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>{trip.title} · {trip.batch} · {trip.city}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Mata uang asal">
            <select value={draft.currency} onChange={(event) => setDraft({ ...draft, currency: event.target.value as Currency })} className={selectClass}>
              {(["JPY", "THB", "KRW"] as Currency[]).map((currency) => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Harga asal (mata uang asing)">
            <input type="number" step="0.01" value={draft.priceForeign} onChange={(event) => setDraft({ ...draft, priceForeign: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Harga jual (IDR)">
            <input type="number" value={draft.priceIdr} onChange={(event) => setDraft({ ...draft, priceIdr: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Fee jastip (%)">
            <input type="number" value={draft.feePct} onChange={(event) => setDraft({ ...draft, feePct: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Kuota total">
            <input type="number" value={draft.quota} onChange={(event) => setDraft({ ...draft, quota: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Berat / pcs (kg)">
            <input type="number" step="0.01" value={draft.weightKg} onChange={(event) => setDraft({ ...draft, weightKg: Number(event.target.value) })} className={inputClass} />
          </AdminField>
          <AdminField label="Badge etalase">
            <input value={draft.badge ?? ""} onChange={(event) => setDraft({ ...draft, badge: event.target.value })} className={inputClass} placeholder="Batch Tokyo / Closing Soon" />
          </AdminField>
          <AdminField label="Deskripsi" className="sm:col-span-2">
            <textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={3} className="w-full rounded-lg border border-line px-2.5 py-2 text-[10px] outline-none focus:border-brand" />
          </AdminField>
          <AdminField label="Gambar produk (maks 5)" className="sm:col-span-2" hint="Foto pertama menjadi gambar utama etalase. Urutan bisa diubah.">
            <div className="flex flex-wrap gap-1.5">
              {IMAGE_OPTIONS.map((image) => {
                const index = (draft.images ?? []).indexOf(image);
                const selected = index >= 0;
                return (
                  <button
                    key={image}
                    type="button"
                    onClick={() => {
                      const current = draft.images ?? [draft.image];
                      if (selected) {
                        if (current.length <= 1) return;
                        const next = current.filter((entry) => entry !== image);
                        setDraft({ ...draft, images: next, image: next[0] });
                      } else {
                        if (current.length >= 5) return;
                        const next = [...current, image];
                        setDraft({ ...draft, images: next, image: next[0] });
                      }
                    }}
                    className={cn(
                      "relative h-12 w-12 overflow-hidden rounded-lg border-2 bg-surface-low",
                      selected ? "border-brand" : "border-transparent hover:border-line-strong",
                    )}
                    title={selected ? "Klik untuk hapus dari galeri" : "Klik untuk tambah ke galeri"}
                  >
                    <Image src={image} alt="" fill sizes="48px" className="object-cover" />
                    {selected && (
                      <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl bg-brand text-[7px] font-bold text-white">
                        {index + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {(draft.images ?? []).length > 0 && (
              <div className="mt-2 space-y-1">
                {(draft.images ?? []).map((image, index) => (
                  <div key={`${image}-${index}`} className="flex items-center gap-2 rounded-lg bg-surface-low px-2 py-1">
                    <div className="relative h-7 w-7 overflow-hidden rounded bg-card">
                      <Image src={image} alt="" fill sizes="28px" className="object-cover" />
                    </div>
                    <span className="min-w-0 flex-1 truncate text-[8px] font-semibold text-ink-soft">
                      {index === 0 ? "Utama" : `Foto ${index + 1}`} · {image.split("/").pop()}
                    </span>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        const next = [...(draft.images ?? [])];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        setDraft({ ...draft, images: next, image: next[0] });
                      }}
                      className="rounded px-1 text-[10px] font-bold text-ink-muted disabled:opacity-30"
                      aria-label="Naikkan foto"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === (draft.images ?? []).length - 1}
                      onClick={() => {
                        const next = [...(draft.images ?? [])];
                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                        setDraft({ ...draft, images: next, image: next[0] });
                      }}
                      className="rounded px-1 text-[10px] font-bold text-ink-muted disabled:opacity-30"
                      aria-label="Turunkan foto"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if ((draft.images ?? []).length <= 1) return;
                        const next = (draft.images ?? []).filter((_, entryIndex) => entryIndex !== index);
                        setDraft({ ...draft, images: next, image: next[0] });
                      }}
                      className="rounded px-1 text-[10px] font-bold text-ink-muted hover:text-rose-500"
                      aria-label="Hapus foto"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </AdminField>
        </div>

        <div className="mt-4 rounded-xl border border-line bg-surface-low/60 p-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-ink">Varian & kuota</p>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, variants: [...(draft.variants ?? []), emptyVariant()] })}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2 py-1 text-[8.5px] font-bold text-ink-soft hover:text-brand"
            >
              <Plus className="h-3 w-3" /> Varian
            </button>
          </div>
          <div className="mt-2 space-y-1.5">
            {(draft.variants ?? []).map((variant, index) => (
              <div key={variant.id} className="grid gap-1.5 sm:grid-cols-[1.4fr_1fr_0.8fr_auto]">
                <input
                  value={variant.label}
                  onChange={(event) => {
                    const variants = [...(draft.variants ?? [])];
                    variants[index] = { ...variant, label: event.target.value };
                    setDraft({ ...draft, variants });
                  }}
                  placeholder="Label varian"
                  className={inputClass}
                />
                <input
                  type="number"
                  value={variant.priceIdrOverride ?? ""}
                  onChange={(event) => {
                    const variants = [...(draft.variants ?? [])];
                    variants[index] = { ...variant, priceIdrOverride: event.target.value ? Number(event.target.value) : undefined };
                    setDraft({ ...draft, variants });
                  }}
                  placeholder="Harga override (Rp)"
                  className={inputClass}
                />
                <input
                  type="number"
                  value={variant.quota ?? ""}
                  onChange={(event) => {
                    const variants = [...(draft.variants ?? [])];
                    variants[index] = { ...variant, quota: Number(event.target.value) };
                    setDraft({ ...draft, variants });
                  }}
                  placeholder="Kuota"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, variants: (draft.variants ?? []).filter((entry) => entry.id !== variant.id) })}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-faint hover:border-rose-200 hover:text-rose-600"
                  aria-label="Hapus varian"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[9.5px] font-semibold text-ink-soft">
          <input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} className="h-3.5 w-3.5 accent-teal-700" />
          Langsung tampilkan di etalase publik
        </label>

        {error && <p className="mt-2 text-[10px] font-medium text-rose-600">{error}</p>}

        <div className="mt-4 flex gap-2">
          <AdminButton variant="secondary" className="flex-1" onClick={onClose}>Batal</AdminButton>
          <AdminButton type="submit" className="flex-1">
            {item ? "Simpan Perubahan" : "Tambah Item"}
          </AdminButton>
        </div>
      </form>
    </Modal>
  );
}
