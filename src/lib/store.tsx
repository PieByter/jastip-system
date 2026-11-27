"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEMO_ADDRESS, SEED_STATE } from "@/lib/data";
import { formatDateRange, formatIDR } from "@/lib/format";
import { canTransition } from "@/lib/status";
import type {
  Address,
  AppState,
  AuditLog,
  CartLine,
  HandoverMethod,
  Item,
  ItemDraft,
  Order,
  OrderItem,
  OrderRequest,
  Payment,
  PaymentType,
  Receipt,
  RequestEvidence,
  Settings,
  Trip,
  TripDraft,
  User,
} from "@/lib/types";

const STORAGE_KEY = "titipgo-demo-state-v2";

type ProofInput = {
  url?: string;
  name?: string;
};

type Toast = { id: number; message: string; description?: string };

type CartIssue = { key: string; itemName: string; message: string };

type JastipContextValue = {
  state: AppState;
  hydrated: boolean;
  user: User | null;
  tripById: (id: string) => Trip | undefined;
  itemById: (id: string) => Item | undefined;
  cartLines: Array<{ line: CartLine; item: Item; variantLabel?: string; unitPrice: number; lineTotal: number }>;
  cartCount: number;
  cartSubtotal: number;
  cartFee: number;
  cartTotal: number;
  cartIssues: CartIssue[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  authOpen: boolean;
  authMode: "login" | "register";
  setAuthMode: (mode: "login" | "register") => void;
  openAuth: () => void;
  closeAuth: () => void;
  signIn: (email: string, password: string) => { ok: boolean; error?: string };
  signUp: (input: { name: string; email: string; phone: string }) => { ok: boolean; error?: string };
  signOut: () => void;
  addToCart: (itemId: string, variantId?: string, qty?: number) => { ok: boolean; message?: string };
  updateCartQty: (itemId: string, variantId: string | undefined, qty: number) => void;
  removeFromCart: (itemId: string, variantId?: string) => void;
  clearCart: () => void;
  createOrders: (input: {
    address: Address;
    handover: HandoverMethod;
    proof?: ProofInput;
    bank?: string;
    sender?: string;
    transferTime?: string;
    uniqueCodes?: Record<string, number>;
  }) => string[];
  submitPayment: (
    code: string,
    type: PaymentType,
    input: { proof?: ProofInput; bank?: string; sender?: string; transferTime?: string },
  ) => void;
  confirmPayment: (code: string, type: PaymentType) => void;
  rejectPayment: (code: string, type: PaymentType, reason: string) => void;
  setFulfillmentByItem: (tripId: string, itemId: string, status: OrderItem["fulfillmentStatus"], variantLabel?: string) => void;
  updateOrderItemActual: (
    orderCode: string,
    orderItemId: string,
    input: { purchasedQty?: number; actualPriceForeign?: number; status?: OrderItem["fulfillmentStatus"] },
  ) => void;
  allocateShortage: (tripId: string, itemId: string, variantLabel: string | undefined, actualQty: number) => void;
  setOrderStatus: (code: string, status: Order["status"], note?: string) => void;
  bulkSetOrderStatus: (codes: string[], status: Order["status"], note?: string) => void;
  setShipping: (
    code: string,
    input: { cost: number; courier?: string; trackingNo?: string; note?: string; method?: HandoverMethod },
  ) => void;
  markShipped: (code: string, courier: string, trackingNo: string) => void;
  markDelivered: (code: string) => void;
  setTripInTransit: (tripId: string) => void;
  requestCancellation: (code: string, reason: string) => void;
  submitClaim: (
    code: string,
    input: { orderItemId: string; reason: string; description: string; evidence: RequestEvidence[] },
  ) => void;
  revokeReceipt: (orderCode: string) => void;
  createItem: (draft: ItemDraft) => string;
  updateItem: (id: string, patch: Partial<Item>) => void;
  toggleItemActive: (id: string) => void;
  duplicateItem: (id: string) => string | null;
  softDeleteItem: (id: string) => void;
  bulkUpdateItems: (ids: string[], patch: Partial<Item>) => void;
  createTrip: (draft: TripDraft) => string;
  updateTrip: (id: string, patch: Partial<Trip>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  decideRequest: (
    orderCode: string,
    requestId: string,
    input: {
      status: "approved" | "rejected";
      decision: string;
      refundAmount?: number;
      deduction?: number;
      executeRefund?: boolean;
      refundProofName?: string;
    },
  ) => void;
  executeRefund: (orderCode: string, proofName?: string, note?: string) => void;
  sweepAutomation: () => void;
  updateProfile: (patch: { name?: string; phone?: string }) => void;
  saveAddress: (address: Address) => void;
  resetDemo: () => void;
  toast: Toast | null;
  notify: (message: string, description?: string) => void;
};

const JastipContext = createContext<JastipContextValue | null>(null);

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function hash(): string {
  const raw = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "")
    : Math.random().toString(16).slice(2).padEnd(16, "0");
  return `${raw.slice(0, 13)}-${raw.slice(13, 17)}`;
}

function receiptNumber(orders: Order[]): string {
  const count = orders.filter((order) => order.receipt).length;
  return `REC-2026-TYO-${String(4829 + count + 1).padStart(5, "0")}`;
}

function cityCode(trip: Trip | undefined): string {
  if (!trip) return "JKT";
  return trip.city === "Bangkok" ? "BKK" : trip.city === "Seoul" ? "SEL" : "TYO";
}

function nextOrderCode(orders: Order[], trip: Trip | undefined): string {
  const prefix = `TITIP-${cityCode(trip)}-`;
  let candidate = 8826;
  const used = new Set(orders.map((order) => order.code));
  while (used.has(`${prefix}${candidate}`)) candidate += 1;
  return `${prefix}${candidate}`;
}

function uniqueThreeDigits(): number {
  return 100 + Math.floor(Math.random() * 900);
}

function appendEvent(order: Order, type: Order["events"][number]["type"], title: string, description?: string, actor?: string): Order {
  return {
    ...order,
    events: [
      ...order.events,
      {
        id: randomId("ev"),
        type,
        title,
        description,
        actor,
        at: new Date().toISOString(),
      },
    ],
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function appendAudit(
  state: AppState,
  entry: {
    action: string;
    entity: AuditLog["entity"];
    entityId: string;
    summary: string;
    diff?: Record<string, unknown>;
    actorId?: string;
    actorName?: string;
  },
): AppState {
  const actor = state.users.find((user) => user.role === "admin");
  return {
    ...state,
    auditLogs: [
      {
        id: randomId("audit"),
        actorId: entry.actorId ?? actor?.id ?? "system",
        actorName: entry.actorName ?? actor?.name ?? "System",
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        summary: entry.summary,
        diff: entry.diff,
        createdAt: new Date().toISOString(),
      },
      ...(state.auditLogs ?? []),
    ],
  };
}

function releaseStock(items: Item[], orderItems: OrderItem[]): Item[] {
  const qtyByItem = new Map<string, number>();
  const qtyByVariant = new Map<string, number>();
  for (const line of orderItems) {
    qtyByItem.set(line.itemId, (qtyByItem.get(line.itemId) ?? 0) + line.qty);
    const variant = line.variantId
      ? line.variantId
      : undefined;
    if (variant) {
      qtyByVariant.set(`${line.itemId}:${variant}`, (qtyByVariant.get(`${line.itemId}:${variant}`) ?? 0) + line.qty);
    }
  }
  return items.map((item) => {
    const releaseQty = qtyByItem.get(item.id) ?? 0;
    if (!releaseQty) return item;
    return {
      ...item,
      sold: Math.max(0, item.sold - releaseQty),
      variants: item.variants.map((variant) => {
        const variantRelease = qtyByVariant.get(`${item.id}:${variant.id}`) ?? 0;
        if (!variantRelease || typeof variant.sold !== "number") return variant;
        return { ...variant, sold: Math.max(0, variant.sold - variantRelease) };
      }),
    };
  });
}

function resolvePrice(item: Item, variantId?: string): { unitPrice: number; variantLabel?: string } {
  const variant = item.variants.find((entry) => entry.id === variantId) ?? item.variants[0];
  const unitPrice = variant?.priceIdrOverride ?? item.priceIdr;
  return { unitPrice, variantLabel: variant?.label };
}

function addLineToState(state: AppState, userId: string, itemId: string, variantId?: string, qty = 1): AppState {
  const item = state.items.find((entry) => entry.id === itemId);
  if (!item || !item.isActive || item.deletedAt) return state;
  const resolvedVariant = variantId ?? item.variants[0]?.id;
  const remaining = item.quota - item.sold;
  const existing = state.cart.find(
    (line) => line.itemId === itemId && (line.variantId ?? undefined) === (resolvedVariant ?? undefined),
  );
  const nextQty = Math.min((existing?.qty ?? 0) + qty, Math.max(0, remaining));
  if (nextQty <= 0) return state;
  const cart = existing
    ? state.cart.map((line) =>
        line.itemId === itemId && line.variantId === resolvedVariant ? { ...line, qty: nextQty } : line,
      )
    : [...state.cart, { itemId, variantId: resolvedVariant, qty: nextQty }];
  return { ...state, cart };
}

export function JastipProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => clone(SEED_STATE));
  const [hydrated, setHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [toast, setToast] = useState<Toast | null>(null);
  const pendingCart = useRef<{ itemId: string; variantId?: string; qty: number } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, description?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, description });
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AppState;
        if (parsed?.orders && parsed?.items && parsed?.trips) {
          setState({ ...parsed, auditLogs: parsed.auditLogs ?? [] });
        }
      }
    } catch {
      // Corrupt demo state falls back to seed.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded for uploaded demo images; ignore.
    }
  }, [state, hydrated]);

  const user = useMemo(
    () => state.users.find((entry) => entry.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const tripById = useCallback((id: string) => state.trips.find((trip) => trip.id === id), [state.trips]);
  const itemById = useCallback((id: string) => state.items.find((item) => item.id === id), [state.items]);

  const cartLines = useMemo(() => {
    return state.cart
      .map((line) => {
        const item = state.items.find((entry) => entry.id === line.itemId);
        if (!item) return null;
        const { unitPrice, variantLabel } = resolvePrice(item, line.variantId);
        return { line, item, variantLabel, unitPrice, lineTotal: unitPrice * line.qty };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }, [state.cart, state.items]);

  const cartCount = cartLines.reduce((total, entry) => total + entry.line.qty, 0);
  const cartSubtotal = cartLines.reduce((total, entry) => total + entry.lineTotal, 0);
  const cartFee = Math.round((cartSubtotal * state.settings.defaultFeePct) / 100);
  const cartTotal = cartSubtotal + cartFee;
  const cartIssues: CartIssue[] = cartLines.flatMap(({ line, item, variantLabel }) => {
    const trip = state.trips.find((entry) => entry.id === item.tripId);
    const keyBase = `${item.id}:${line.variantId ?? "default"}`;
    const issues: CartIssue[] = [];
    if (!item.isActive || item.deletedAt) {
      issues.push({ key: `${keyBase}:inactive`, itemName: item.name, message: "Item sudah dinonaktifkan admin." });
    }
    if (!trip || trip.status !== "open") {
      issues.push({ key: `${keyBase}:trip`, itemName: item.name, message: "Trip sudah ditutup / tidak menerima order baru." });
    }
    const remaining = Math.max(0, item.quota - item.sold);
    if (line.qty > remaining) {
      issues.push({
        key: `${keyBase}:quota`,
        itemName: `${item.name}${variantLabel ? ` (${variantLabel})` : ""}`,
        message: `Qty di keranjang ${line.qty} melebihi sisa kuota ${remaining}.`,
      });
    }
    return issues;
  });

  const openAuth = useCallback(() => setAuthOpen(true), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const signIn = useCallback(
    (email: string, password: string) => {
      const found = state.users.find((entry) => entry.email.toLowerCase() === email.trim().toLowerCase());
      if (!found) return { ok: false, error: "Akun tidak ditemukan. Coba akun demo di bawah." };
      if (!password.trim()) return { ok: false, error: "Kata sandi wajib diisi." };

      let nextState: AppState = { ...state, currentUserId: found.id };
      if (pendingCart.current) {
        nextState = addLineToState(
          nextState,
          found.id,
          pendingCart.current.itemId,
          pendingCart.current.variantId,
          pendingCart.current.qty,
        );
        pendingCart.current = null;
      }
      setState(nextState);
      setAuthOpen(false);
      notify(`Selamat datang, ${found.name.split(" ")[0]}!`, "Sesi demo dimulai. Keranjang dan pesanan tersimpan di browser ini.");
      return { ok: true };
    },
    [state, notify],
  );

  const signUp = useCallback(
    (input: { name: string; email: string; phone: string }) => {
      const email = input.email.trim().toLowerCase();
      if (!input.name.trim() || !email) return { ok: false, error: "Nama dan email wajib diisi." };
      if (state.users.some((entry) => entry.email.toLowerCase() === email)) {
        return { ok: false, error: "Email sudah terdaftar. Silakan masuk." };
      }
      const newUser: User = {
        id: randomId("u"),
        name: input.name.trim(),
        email,
        phone: input.phone.trim() || "-",
        role: "buyer",
        avatarTone: "from-teal-500 to-emerald-700",
      };
      const address: Address = {
        ...DEMO_ADDRESS,
        recipient: newUser.name,
        phone: newUser.phone,
      };
      let next: AppState = {
        ...state,
        users: [...state.users, newUser],
        addresses: { ...state.addresses, [newUser.id]: address },
        currentUserId: newUser.id,
      };
      if (pendingCart.current) {
        next = addLineToState(next, newUser.id, pendingCart.current.itemId, pendingCart.current.variantId, pendingCart.current.qty);
        pendingCart.current = null;
      }
      setState(next);
      setAuthOpen(false);
      notify(`Akun demo dibuat. Selamat datang, ${newUser.name.split(" ")[0]}!`);
      return { ok: true };
    },
    [state, notify],
  );

  const signOut = useCallback(() => {
    setState((current) => ({ ...current, currentUserId: null }));
    setCartOpen(false);
    notify("Kamu sudah keluar dari sesi demo.");
  }, [notify]);

  const addToCart = useCallback(
    (itemId: string, variantId?: string, qty = 1) => {
      if (!state.currentUserId) {
        pendingCart.current = { itemId, variantId, qty };
        setAuthOpen(true);
        return { ok: false, message: "Masuk dulu untuk menambahkan ke keranjang." };
      }
      const item = state.items.find((entry) => entry.id === itemId);
      if (!item) return { ok: false, message: "Barang tidak ditemukan." };
      if (!item.isActive || item.deletedAt) return { ok: false, message: "Barang sudah dinonaktifkan." };
      const itemTrip = state.trips.find((entry) => entry.id === item.tripId);
      if (!itemTrip || itemTrip.status !== "open") return { ok: false, message: "Trip sudah ditutup untuk order baru." };
      if (item.sold >= item.quota) return { ok: false, message: "Kuota barang ini sudah habis." };
      const existing = state.cart.find(
        (line) => line.itemId === itemId && (line.variantId ?? undefined) === (variantId ?? item.variants[0]?.id),
      );
      if ((existing?.qty ?? 0) + qty > item.quota - item.sold) {
        return { ok: false, message: "Jumlah melebihi sisa kuota bagasi." };
      }
      setState((current) => addLineToState(current, current.currentUserId!, itemId, variantId, qty));
      setCartOpen(true);
      notify(`${item.name.split(" ").slice(0, 4).join(" ")} masuk keranjang.`);
      return { ok: true };
    },
    [state.currentUserId, state.items, state.cart, state.trips, notify],
  );

  const updateCartQty = useCallback((itemId: string, variantId: string | undefined, qty: number) => {
    setState((current) => {
      if (qty <= 0) {
        return {
          ...current,
          cart: current.cart.filter((line) => !(line.itemId === itemId && (line.variantId ?? undefined) === (variantId ?? undefined))),
        };
      }
      return {
        ...current,
        cart: current.cart.map((line) =>
          line.itemId === itemId && (line.variantId ?? undefined) === (variantId ?? undefined)
            ? { ...line, qty }
            : line,
        ),
      };
    });
  }, []);

  const removeFromCart = useCallback((itemId: string, variantId?: string) => {
    setState((current) => ({
      ...current,
      cart: current.cart.filter(
        (line) => !(line.itemId === itemId && (line.variantId ?? undefined) === (variantId ?? undefined)),
      ),
    }));
  }, []);

  const clearCart = useCallback(() => setState((current) => ({ ...current, cart: [] })), []);

  const createOrders = useCallback(
    (input: {
      address: Address;
      handover: HandoverMethod;
      proof?: ProofInput;
      bank?: string;
      sender?: string;
      transferTime?: string;
      uniqueCodes?: Record<string, number>;
    }) => {
      const current = state;
      if (!current.currentUserId) return [];
      const me = current.users.find((entry) => entry.id === current.currentUserId);
      if (!me) return [];

      const groups = new Map<string, Array<{ line: CartLine; item: Item; unitPrice: number; variantLabel?: string }>>();
      for (const line of current.cart) {
        const item = current.items.find((entry) => entry.id === line.itemId);
        if (!item || !item.isActive || item.deletedAt) continue;
        const itemTrip = current.trips.find((entry) => entry.id === item.tripId);
        if (!itemTrip || itemTrip.status !== "open") continue;
        const resolved = resolvePrice(item, line.variantId);
        const key = item.tripId;
        const group = groups.get(key) ?? [];
        group.push({ line, item, unitPrice: resolved.unitPrice, variantLabel: resolved.variantLabel });
        groups.set(key, group);
      }
      if (!groups.size) return [];

      const newOrders: Order[] = [];
      const soldMap = new Map<string, number>();
      const variantSoldMap = new Map<string, number>();
      const now = new Date();
      let codePool = current.orders;
      for (const [tripId, entries] of groups) {
        for (const entry of entries) {
          soldMap.set(entry.item.id, (soldMap.get(entry.item.id) ?? 0) + entry.line.qty);
          if (entry.line.variantId) {
            const key = `${entry.item.id}:${entry.line.variantId}`;
            variantSoldMap.set(key, (variantSoldMap.get(key) ?? 0) + entry.line.qty);
          }
        }
        const trip = current.trips.find((entry) => entry.id === tripId);
        const subtotal = entries.reduce((total, entry) => total + entry.unitPrice * entry.line.qty, 0);
        const feeTotal = Math.round((subtotal * current.settings.defaultFeePct) / 100);
        const uniqueCode = input.uniqueCodes?.[tripId] ?? uniqueThreeDigits();
        const total = subtotal + feeTotal + uniqueCode;
        const code = nextOrderCode(codePool, trip);
        const expiresAt = new Date(now.getTime() + current.settings.paymentExpiryHours * 3_600_000).toISOString();
        const proofPayment: Payment | null = input.proof?.url
          ? {
              id: randomId("pay"),
              type: "items",
              method: "transfer",
              bank: input.bank ?? "BCA",
              amount: total,
              status: "submitted",
              proofUrl: input.proof.url,
              proofName: input.proof.name,
              sender: input.sender || me.name,
              transferTime: input.transferTime,
              submittedAt: now.toISOString(),
            }
          : null;
        const order: Order = {
          id: randomId("ord"),
          code,
          userId: me.id,
          buyerName: me.name,
          buyerPhone: me.phone,
          tripId,
          status: proofPayment ? "PAYMENT_SUBMITTED" : "PENDING_PAYMENT",
          items: entries.map((entry) => ({
            id: randomId("oi"),
            itemId: entry.item.id,
            variantId: entry.line.variantId,
            variantLabel: entry.variantLabel,
            nameSnapshot: entry.item.name,
            brand: entry.item.brand,
            image: entry.item.image,
            store: entry.item.store,
            country: entry.item.country,
            flag: entry.item.flag,
            currency: entry.item.currency,
            priceForeign: entry.item.priceForeign,
            fxRateSnapshot: trip?.fxRate ?? 1,
            unitPriceIdr: entry.unitPrice,
            qty: entry.line.qty,
            weightKg: entry.item.weightKg,
            fulfillmentStatus: "pending",
          })),
          subtotal,
          feeTotal,
          uniqueCode,
          total,
          handoverMethod: input.handover,
          address: input.address,
          tncVersion: "v1.2 · 26 Nov 2026",
          createdAt: now.toISOString(),
          expiresAt,
          shipment: {
            method: input.handover,
            shippingCost: input.handover === "pickup" ? 0 : undefined,
          },
          payments: [
            proofPayment ?? {
              id: randomId("pay"),
              type: "items",
              method: "transfer",
              bank: "BCA",
              amount: total,
              status: "pending",
            },
          ],
          events: [
            {
              id: randomId("ev"),
              type: "created",
              title: "Order Dibuat & Reservasi Kuota Bagasi",
              description: `Kuota bagasi terkunci untuk ${entries.length} SKU, ${entries.reduce((sum, entry) => sum + entry.line.qty, 0)} pcs.`,
              at: now.toISOString(),
            },
            ...(proofPayment
              ? [
                  {
                    id: randomId("ev"),
                    type: "proof_submitted" as const,
                    title: "Bukti Pembayaran Diunggah",
                    description: "Menunggu verifikasi admin. Sistem mencocokkan 3 digit kode unik secara otomatis.",
                    at: now.toISOString(),
                  },
                ]
              : []),
          ],
          requests: [],
        };
        newOrders.push(order);
        codePool = [...codePool, order];
      }

      setState((prev) => {
        return {
          ...prev,
          cart: [],
          orders: [...prev.orders, ...newOrders],
          items: prev.items.map((item) => {
            const extra = soldMap.get(item.id) ?? 0;
            if (!extra) return item;
            return {
              ...item,
              sold: Math.min(item.quota, item.sold + extra),
              variants: item.variants.map((variant) => {
                const variantExtra = variantSoldMap.get(`${item.id}:${variant.id}`) ?? 0;
                return {
                  ...variant,
                  sold:
                    typeof variant.sold === "number" && typeof variant.quota === "number"
                      ? Math.min(variant.quota, variant.sold + variantExtra)
                      : variant.sold,
                };
              }),
            };
          }),
          addresses: { ...prev.addresses, [me.id]: input.address },
        };
      });

      return newOrders.map((order) => order.code);
    },
    [state],
  );

  const submitPayment = useCallback(
    (
      code: string,
      type: PaymentType,
      input: { proof?: ProofInput; bank?: string; sender?: string; transferTime?: string },
    ) => {
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => {
          if (order.code !== code) return order;
          const existingPayment = order.payments.find((payment) => payment.type === type);
          if (existingPayment?.status === "confirmed") return order;
          const payments = order.payments.map((payment) => {
            if (payment.type !== type) return payment;
            return {
              ...payment,
              status: "submitted" as const,
              bank: input.bank ?? payment.bank,
              sender: input.sender || payment.sender,
              transferTime: input.transferTime ?? payment.transferTime,
              proofUrl: input.proof?.url ?? payment.proofUrl,
              proofName: input.proof?.name ?? payment.proofName,
              submittedAt: new Date().toISOString(),
              rejectReason: undefined,
            };
          });
          const hasPayment = payments.some((payment) => payment.type === type);
          if (!hasPayment) {
            payments.push({
              id: randomId("pay"),
              type,
              method: "transfer",
              bank: input.bank ?? "BCA",
              amount: type === "shipping" ? order.shippingCost ?? 0 : order.total,
              status: "submitted",
              sender: input.sender || order.buyerName,
              transferTime: input.transferTime,
              proofUrl: input.proof?.url,
              proofName: input.proof?.name,
              submittedAt: new Date().toISOString(),
            });
          }
          const updated: Order = {
            ...order,
            payments,
            status: type === "items" ? "PAYMENT_SUBMITTED" : "AWAITING_SHIPPING_PAYMENT",
          };
          return appendEvent(
            updated,
            type === "items" ? "proof_submitted" : "shipping_submitted",
            type === "items" ? "Bukti Pembayaran Diunggah" : "Bukti Pembayaran Ongkir Diunggah",
            type === "items"
              ? "Menunggu verifikasi admin. Pastikan nominal dan 3 digit kode unik sudah sesuai."
              : "Menunggu verifikasi ongkir oleh admin sebelum paket diserahkan ke kurir.",
          );
        }),
      }));
      notify(
        type === "items" ? "Bukti pembayaran terkirim." : "Bukti pembayaran ongkir terkirim.",
        "Admin akan memverifikasi. Status tracking akan diperbarui otomatis.",
      );
    },
    [notify],
  );

  const confirmPayment = useCallback(
    (code: string, type: PaymentType) => {
      setState((current) => {
        let newReceipt: Receipt | null = null;
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          const targetPayment = order.payments.find((payment) => payment.type === type);
          if (!targetPayment || targetPayment.status === "confirmed") return order;
          const payments = order.payments.map((payment) =>
            payment.type === type
              ? {
                  ...payment,
                  status: "confirmed" as const,
                  confirmedAt: new Date().toISOString(),
                  confirmedBy: "Nadya Pratiwi",
                }
              : payment,
          );
          if (type === "items") {
            newReceipt = {
              receiptNo: receiptNumber(current.orders),
              issuedAt: new Date().toISOString(),
              verificationHash: hash(),
              totalPaid: order.total,
              shareToken: hash().replace(/-/g, ""),
              shareExpiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
            };
            const updated: Order = {
              ...order,
              payments,
              status: "PAID",
              paidAt: new Date().toISOString(),
              receipt: newReceipt,
            };
            return appendEvent(
              updated,
              "paid",
              "Pembayaran Titipan Dikonfirmasi",
              `Dana escrow diterima sebesar ${formatIDR(order.total)}. Kuitansi resmi diterbitkan.`,
              "Nadya Pratiwi",
            );
          }
          const updated: Order = { ...order, payments, status: "READY_TO_HANDOVER" };
          return appendEvent(
            updated,
            "ready_to_handover",
            "Ongkir Lunas — Siap Diserahkan",
            "Pembayaran ongkir domestik dikonfirmasi. Paket siap diserahkan ke kurir atau diambil buyer.",
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: type === "items" ? "payment.confirm" : "shipping.confirm",
            entity: "payment",
            entityId: `${code}:${type}`,
            summary:
              type === "items"
                ? `Konfirmasi pembayaran titipan ${formatIDR(current.orders.find((order) => order.code === code)?.total ?? 0)} untuk order #${code}.`
                : `Konfirmasi pembayaran ongkir untuk order #${code}.`,
            diff: { status: { from: "submitted", to: "confirmed" }, type },
          },
        );
      });
      notify(
        type === "items" ? "Pembayaran dikonfirmasi. Order masuk antrean belanja." : "Ongkir dikonfirmasi. Order siap diserahkan.",
      );
    },
    [notify],
  );

  const rejectPayment = useCallback(
    (code: string, type: PaymentType, reason: string) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          const targetPayment = order.payments.find((payment) => payment.type === type);
          if (!targetPayment || targetPayment.status !== "submitted") return order;
          const payments = order.payments.map((payment) =>
            payment.type === type
              ? { ...payment, status: "rejected" as const, rejectReason: reason, confirmedAt: undefined }
              : payment,
          );
          const updated: Order = {
            ...order,
            payments,
            status: type === "items" ? "PENDING_PAYMENT" : "AWAITING_SHIPPING_PAYMENT",
          };
          return appendEvent(
            updated,
            "proof_submitted",
            type === "items" ? "Bukti Pembayaran Ditolak" : "Bukti Ongkir Ditolak",
            reason,
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: type === "items" ? "payment.reject" : "shipping.reject",
            entity: "payment",
            entityId: `${code}:${type}`,
            summary: `Tolak bukti ${type === "items" ? "pembayaran" : "ongkir"} order #${code}: ${reason}`,
            diff: { reason },
          },
        );
      });
      notify("Bukti pembayaran ditolak.", "Buyer dapat mengunggah ulang bukti selama batas waktu belum lewat.");
    },
    [notify],
  );

  const setFulfillmentByItem = useCallback(
    (tripId: string, itemId: string, status: OrderItem["fulfillmentStatus"], variantLabel?: string) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.tripId !== tripId) return order;
          if (!["PAID", "PURCHASING", "IN_TRANSIT", "ARRIVED"].includes(order.status)) return order;
          return {
            ...order,
            items: order.items.map((item) =>
              item.itemId === itemId && (variantLabel === undefined || item.variantLabel === variantLabel)
                ? {
                    ...item,
                    fulfillmentStatus: status,
                    purchasedQty:
                      status === "purchased" || status === "substituted"
                        ? item.qty
                        : status === "unavailable"
                          ? 0
                          : undefined,
                  }
                : item,
            ),
          };
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "fulfillment.update",
            entity: "order",
            entityId: tripId,
            summary: `Checklist belanja: item ${current.items.find((item) => item.id === itemId)?.name ?? itemId}${variantLabel ? ` (${variantLabel})` : ""} ditandai ${status}.`,
            diff: { itemId, variantLabel, status },
          },
        );
      });
    },
    [],
  );

  const updateOrderItemActual = useCallback(
    (
      orderCode: string,
      orderItemId: string,
      input: { purchasedQty?: number; actualPriceForeign?: number; status?: OrderItem["fulfillmentStatus"] },
    ) => {
      setState((current) => {
        let summary = "";
        const orders = current.orders.map((order) => {
          if (order.code !== orderCode) return order;
          const target = order.items.find((item) => item.id === orderItemId);
          if (!target) return order;
          const purchasedQty =
            input.purchasedQty === undefined
              ? target.purchasedQty
              : Math.min(target.qty, Math.max(0, Math.round(input.purchasedQty)));
          const status: OrderItem["fulfillmentStatus"] =
            input.status ??
            (purchasedQty === undefined
              ? target.fulfillmentStatus
              : purchasedQty <= 0
                ? "unavailable"
                : purchasedQty >= target.qty
                  ? "purchased"
                  : "substituted");
          summary = `${target.nameSnapshot}: ${purchasedQty ?? 0}/${target.qty} pcs · harga aktual ${input.actualPriceForeign ?? target.actualPriceForeign ?? "-"} ${target.currency}.`;
          const updated = appendEvent(
            {
              ...order,
              items: order.items.map((item) =>
                item.id === orderItemId
                  ? {
                      ...item,
                      purchasedQty,
                      actualPriceForeign:
                        input.actualPriceForeign === undefined
                          ? item.actualPriceForeign
                          : Math.max(0, input.actualPriceForeign),
                      fulfillmentStatus: status,
                    }
                  : item,
              ),
            },
            "allocation",
            "Qty & Harga Aktual Diperbarui",
            summary,
            "Nadya Pratiwi",
          );
          return updated;
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "fulfillment.actual",
            entity: "order",
            entityId: orderCode,
            summary: summary || `Update qty/harga aktual order #${orderCode}.`,
            diff: { orderItemId, ...input },
          },
        );
      });
      notify("Qty dan harga aktual disimpan.");
    },
    [notify],
  );

  const allocateShortage = useCallback(
    (tripId: string, itemId: string, variantLabel: string | undefined, actualQty: number) => {
      setState((current) => {
        const candidates = current.orders
          .filter((order) => order.tripId === tripId && ["PAID", "PURCHASING", "IN_TRANSIT", "ARRIVED"].includes(order.status))
          .flatMap((order) =>
            order.items
              .filter((item) => item.itemId === itemId && (variantLabel === undefined || item.variantLabel === variantLabel))
              .map((item) => ({ order, item })),
          )
          .sort((a, b) => new Date(a.order.paidAt ?? a.order.createdAt).getTime() - new Date(b.order.paidAt ?? b.order.createdAt).getTime());
        let remaining = Math.max(0, Math.round(actualQty));
        const allocationByLine = new Map<string, { qty: number; status: OrderItem["fulfillmentStatus"] }>();
        for (const { item } of candidates) {
          const allocated = Math.min(item.qty, remaining);
          remaining -= allocated;
          allocationByLine.set(item.id, {
            qty: allocated,
            status:
              allocated <= 0
                ? "unavailable"
                : allocated >= item.qty
                  ? "purchased"
                  : "substituted",
          });
        }
        const orders = current.orders.map((order) => {
          if (order.tripId !== tripId) return order;
          let touched = false;
          const items = order.items.map((item) => {
            const allocation = allocationByLine.get(item.id);
            if (!allocation) return item;
            touched = true;
            return { ...item, purchasedQty: allocation.qty, fulfillmentStatus: allocation.status };
          });
          if (!touched) return order;
          const shortLines = items.filter((item) => allocationByLine.has(item.id) && (allocationByLine.get(item.id)?.qty ?? 0) < item.qty);
          if (shortLines.length === 0) return { ...order, items };
          return appendEvent(
            { ...order, items },
            "allocation",
            "Alokasi Kekurangan Barang",
            shortLines
              .map((item) => `${item.nameSnapshot}${item.variantLabel ? ` (${item.variantLabel})` : ""}: dialokasikan ${allocationByLine.get(item.id)?.qty ?? 0} dari ${item.qty} pcs. Kekurangan diproses refund manual.`)
              .join(" · "),
            "Nadya Pratiwi",
          );
        });
        const itemName = current.items.find((item) => item.id === itemId)?.name ?? itemId;
        return appendAudit(
          { ...current, orders },
          {
            action: "fulfillment.allocate",
            entity: "order",
            entityId: tripId,
            summary: `Alokasi FIFO ${itemName}${variantLabel ? ` (${variantLabel})` : ""}: stok aktual ${actualQty} pcs.`,
            diff: { itemId, variantLabel, actualQty },
          },
        );
      });
      notify("Alokasi kekurangan disimpan.", "Baris yang tidak kebagian ditandai dan perlu refund manual.");
    },
    [notify],
  );

  const setOrderStatus = useCallback(
    (code: string, status: Order["status"], note?: string) => {
      const target = state.orders.find((order) => order.code === code);
      if (!target) return;
      if (!canTransition(target.status, status)) {
        notify(
          "Transisi status tidak valid.",
          `${target.status.replaceAll("_", " ")} → ${status.replaceAll("_", " ")} tidak diizinkan oleh state machine.`,
        );
        return;
      }
      setState((current) => {
        let releasedItems = current.items;
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          if (status === "CANCELLED" && order.status === "PENDING_PAYMENT") {
            releasedItems = releaseStock(releasedItems, order.items);
          }
          const label =
            status === "PURCHASING"
              ? "Shopper mulai berbelanja"
              : status === "IN_TRANSIT"
                ? "Paket dalam perjalanan internasional"
                : status === "ARRIVED"
                  ? "Barang tiba di sortir hub Jakarta"
                  : status === "SHIPPED"
                    ? "Paket diserahkan ke kurir domestik"
                    : status === "DELIVERED"
                      ? "Barang diterima buyer"
                      : status === "COMPLETED"
                        ? "Order selesai"
                        : "Status order diperbarui";
          const type =
            status === "PURCHASING"
              ? "purchasing"
              : status === "IN_TRANSIT"
                ? "in_transit"
                : status === "ARRIVED"
                  ? "arrived"
                  : status === "SHIPPED"
                    ? "shipped"
                    : status === "DELIVERED"
                      ? "delivered"
                      : status === "COMPLETED"
                        ? "completed"
                        : "created";
          return appendEvent({ ...order, status }, type, label, note, "Nadya Pratiwi");
        });
        return appendAudit(
          { ...current, items: releasedItems, orders },
          {
            action: "order.status",
            entity: "order",
            entityId: code,
            summary: `Ubah status order #${code} menjadi ${status.replaceAll("_", " ")}.`,
            diff: { to: status, note },
          },
        );
      });
      notify(`Status order diperbarui menjadi ${status.replaceAll("_", " ").toLowerCase()}.`);
    },
    [notify, state.orders],
  );

  const bulkSetOrderStatus = useCallback(
    (codes: string[], status: Order["status"], note?: string) => {
      const codeSet = new Set(codes);
      const eligibleCount = state.orders.filter((order) => {
        if (!codeSet.has(order.code)) return false;
        if (!canTransition(order.status, status)) return false;
        if (status === "IN_TRANSIT" && order.items.some((item) => item.fulfillmentStatus === "pending")) return false;
        return true;
      }).length;
      let updated = 0;
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (!codeSet.has(order.code)) return order;
          if (!canTransition(order.status, status)) return order;
          if (status === "IN_TRANSIT" && order.items.some((item) => item.fulfillmentStatus === "pending")) {
            return order;
          }
          updated += 1;
          const label =
            status === "PURCHASING"
              ? "Shopper mulai berbelanja"
              : status === "IN_TRANSIT"
                ? "Paket dalam perjalanan internasional"
                : status === "ARRIVED"
                  ? "Barang tiba di sortir hub Jakarta"
                  : status === "COMPLETED"
                    ? "Order selesai"
                    : "Status order diperbarui";
          const type: Order["events"][number]["type"] =
            status === "PURCHASING"
              ? "purchasing"
              : status === "IN_TRANSIT"
                ? "in_transit"
                : status === "ARRIVED"
                  ? "arrived"
                  : status === "COMPLETED"
                    ? "completed"
                    : "created";
          return appendEvent({ ...order, status }, type, label, note, "Nadya Pratiwi");
        });
        if (updated === 0) return current;
        return appendAudit(
          { ...current, orders },
          {
            action: "order.bulk_status",
            entity: "order",
            entityId: codes.join(","),
            summary: `Bulk update ${updated} order ke ${status.replaceAll("_", " ")}.`,
            diff: { codes, to: status, note },
          },
        );
      });
      notify(
        eligibleCount > 0 ? `${eligibleCount} order diperbarui.` : "Tidak ada order yang memenuhi syarat.",
        status === "IN_TRANSIT" ? "Order dengan baris belum resolve dilewati otomatis." : undefined,
      );
    },
    [notify, state.orders],
  );

  const setShipping = useCallback(
    (code: string, input: { cost: number; courier?: string; trackingNo?: string; note?: string; method?: HandoverMethod }) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          if (!["ARRIVED", "AWAITING_SHIPPING_PAYMENT"].includes(order.status)) return order;
          const method = input.method ?? order.handoverMethod;
          const isPickup = method === "pickup";
          const payments = order.payments.some((payment) => payment.type === "shipping")
            ? order.payments.map((payment) =>
                payment.type === "shipping"
                  ? { ...payment, amount: input.cost, status: isPickup ? ("confirmed" as const) : payment.status }
                  : payment,
              )
            : [
                ...order.payments,
                {
                  id: randomId("pay"),
                  type: "shipping" as const,
                  method: "transfer" as const,
                  bank: "BCA",
                  amount: input.cost,
                  status: isPickup ? ("confirmed" as const) : ("pending" as const),
                },
              ];
          const updated: Order = {
            ...order,
            shippingCost: isPickup ? 0 : input.cost,
            handoverMethod: method,
            status: isPickup ? "READY_TO_HANDOVER" : "AWAITING_SHIPPING_PAYMENT",
            shipment: {
              ...order.shipment,
              method,
              courier: input.courier,
              trackingNo: input.trackingNo,
              shippingCost: isPickup ? 0 : input.cost,
              costNote: input.note,
            },
            payments,
          };
          return appendEvent(
            updated,
            isPickup ? "ready_to_handover" : "shipping_cost",
            isPickup ? "Pickup Hub — Siap Diambil" : "Ongkir Domestik Ditetapkan",
            isPickup
              ? "Buyer memilih pickup di Jakarta Hub. Tidak ada biaya ongkir."
              : `${input.courier ?? "Kurir"} · ${formatIDR(input.cost)}. ${input.note ?? "Menunggu pembayaran ongkir buyer."}`,
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "shipping.cost",
            entity: "shipping",
            entityId: code,
            summary: `Input ongkir domestik ${formatIDR(input.cost)} untuk order #${code}.`,
            diff: { cost: input.cost, courier: input.courier, method: input.method },
          },
        );
      });
      notify("Ongkir dan data pengiriman disimpan.");
    },
    [notify],
  );

  const markShipped = useCallback(
    (code: string, courier: string, trackingNo: string) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          if (order.status === "SHIPPED") return order;
          if (order.status !== "READY_TO_HANDOVER") return order;
          const confirmedTotal = order.payments
            .filter((payment) => payment.status === "confirmed")
            .reduce((sum, payment) => sum + payment.amount, 0);
          const requiredTotal = order.total + (order.shippingCost ?? 0);
          if (confirmedTotal < requiredTotal) return order;
          return appendEvent(
            {
              ...order,
              status: "SHIPPED",
              shipment: {
                ...order.shipment,
                courier,
                trackingNo,
                shippedAt: new Date().toISOString(),
              },
            },
            "shipped",
            "Paket Diserahkan ke Kurir",
            `${courier} · Resi ${trackingNo}`,
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "shipping.shipped",
            entity: "shipping",
            entityId: code,
            summary: `Paket #${code} diserahkan ke ${courier} dengan resi ${trackingNo}.`,
            diff: { courier, trackingNo },
          },
        );
      });
      notify("Resi tersimpan. Buyer dapat melacak paket.");
    },
    [notify],
  );

  const markDelivered = useCallback(
    (code: string) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.code !== code) return order;
          if (order.status === "DELIVERED") return order;
          if (order.status !== "SHIPPED") return order;
          return appendEvent(
            {
              ...order,
              status: "DELIVERED",
              shipment: { ...order.shipment, deliveredAt: new Date().toISOString() },
            },
            "delivered",
            "Barang Diterima — Jendela Klaim Dibuka",
            "Jendela klaim 2x24 jam dibuka sejak barang diterima.",
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "shipping.delivered",
            entity: "shipping",
            entityId: code,
            summary: `Order #${code} ditandai DELIVERED; jendela klaim dibuka.`,
          },
        );
      });
      notify("Order ditandai diterima. Jendela klaim 2x24 jam dibuka.");
    },
    [notify],
  );

  const setTripInTransit = useCallback(
    (tripId: string) => {
      setState((current) => {
        if (current.trips.find((trip) => trip.id === tripId)?.status === "in_transit") return current;
        const trips: Trip[] = current.trips.map((trip) =>
          trip.id === tripId
            ? { ...trip, status: "in_transit" as const, usedKg: Math.min(trip.capacityKg, trip.usedKg + 2.4) }
            : trip,
        );
        const orders = current.orders.map((order) => {
          if (order.tripId !== tripId) return order;
          if (!["PAID", "PURCHASING"].includes(order.status)) return order;
          return appendEvent(
            { ...order, status: "IN_TRANSIT" },
            "in_transit",
            "Paket Dalam Perjalanan Internasional",
            "Seluruh baris belanja telah diselesaikan. Paket dikirim dari Tokyo menuju Jakarta.",
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, trips, orders },
          {
            action: "trip.in_transit",
            entity: "trip",
            entityId: tripId,
            summary: `Trip ${current.trips.find((trip) => trip.id === tripId)?.title ?? tripId} diperbarui ke IN_TRANSIT.`,
          },
        );
      });
      notify("Trip diperbarui ke IN_TRANSIT.", "Semua order aktif pada trip ini ikut diperbarui dan event tercatat.");
    },
    [notify],
  );

  const requestCancellation = useCallback(
    (code: string, reason: string) => {
      setState((current) => {
        let releasedItems = current.items;
        const orders: Order[] = current.orders.map((order) => {
          if (order.code !== code) return order;
          const request: OrderRequest = {
            id: randomId("req"),
            type: "cancel",
            status: order.status === "PENDING_PAYMENT" ? "approved" : "open",
            reason,
            createdAt: new Date().toISOString(),
          };
          if (order.status === "PENDING_PAYMENT") {
            releasedItems = releaseStock(current.items, order.items);
            return {
              ...order,
              status: "CANCELLED" as const,
              requests: [...order.requests, request],
              events: [
                ...order.events,
                {
                  id: randomId("ev"),
                  type: "cancelled" as const,
                  title: "Order Dibatalkan oleh Buyer",
                  description: `${reason} · Kuota bagasi dikembalikan ke etalase.`,
                  at: new Date().toISOString(),
                },
              ],
            };
          }
          return { ...order, requests: [...order.requests, request] };
        });
        return { ...current, items: releasedItems, orders };
      });
      notify("Permintaan pembatalan dikirim.", "Admin akan meninjau sesuai kebijakan potongan komisi.");
    },
    [notify],
  );

  const submitClaim = useCallback(
    (
      code: string,
      input: { orderItemId: string; reason: string; description: string; evidence: RequestEvidence[] },
    ) => {
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => {
          if (order.code !== code) return order;
          if (order.status !== "DELIVERED") return order;
          const alreadyActive = order.requests.some(
            (request) =>
              request.type === "claim" &&
              request.orderItemId === input.orderItemId &&
              (request.status === "open" || request.status === "approved"),
          );
          if (alreadyActive) return order;
          const line = order.items.find((item) => item.id === input.orderItemId);
          const request: OrderRequest = {
            id: randomId("req"),
            type: "claim",
            status: "open",
            orderItemId: input.orderItemId,
            reason: input.reason,
            description: input.description,
            evidence: input.evidence,
            createdAt: new Date().toISOString(),
          };
          return appendEvent(
            { ...order, requests: [...order.requests, request] },
            "claim",
            "Klaim Penggantian Diajukan",
            `${line?.nameSnapshot ?? input.orderItemId}: ${input.reason}. ${input.description} · ${input.evidence.length} bukti.`,
          );
        }),
      }));
      notify("Klaim terkirim.", "Tim akan meninjau bukti dan memberi keputusan maksimal 2x24 jam.");
    },
    [notify],
  );

  const revokeReceipt = useCallback(
    (orderCode: string) => {
      setState((current) => {
        const orders = current.orders.map((order) =>
          order.code === orderCode && order.receipt && !order.receipt.revokedAt
            ? { ...order, receipt: { ...order.receipt, revokedAt: new Date().toISOString() } }
            : order,
        );
        return appendAudit(
          { ...current, orders },
          {
            action: "receipt.revoke",
            entity: "order",
            entityId: orderCode,
            summary: `Cabut tautan verifikasi kuitansi order #${orderCode}.`,
          },
        );
      });
      notify("Tautan verifikasi kuitansi dicabut.");
    },
    [notify],
  );

  const createItem = useCallback(
    (draft: ItemDraft) => {
      const id = randomId("itm");
      setState((current) => {
        const trip = current.trips.find((entry) => entry.id === draft.tripId) ?? current.trips[0];
        const baseSlug = slugify(draft.slug?.trim() || draft.name) || id;
        let slug = baseSlug;
        let suffix = 2;
        while (current.items.some((item) => item.slug === slug && !item.deletedAt)) {
          slug = `${baseSlug}-${suffix}`;
          suffix += 1;
        }
        const variants = (draft.variants?.length ? draft.variants : [{ id: randomId("var"), label: "Standar", quota: draft.quota, sold: 0 }]).map(
          (variant, index) => ({
            id: variant.id || randomId("var"),
            label: variant.label || `Varian ${index + 1}`,
            priceIdrOverride: variant.priceIdrOverride,
            quota: variant.quota ?? draft.quota,
            sold: variant.sold ?? 0,
          }),
        );
        const images = draft.images?.filter(Boolean).length ? draft.images.filter(Boolean) : [draft.image];
        const item: Item = {
          id,
          slug,
          tripId: draft.tripId,
          name: draft.name.trim(),
          brand: draft.brand.trim(),
          description: draft.description.trim(),
          category: draft.category.trim() || "Lainnya",
          store: draft.store.trim(),
          country: trip?.country ?? "-",
          countryCode: trip?.countryCode ?? "-",
          flag: trip?.flag ?? "🌏",
          city: trip?.city ?? "-",
          currency: draft.currency,
          priceForeign: draft.priceForeign,
          priceIdr: draft.priceIdr,
          feePct: draft.feePct,
          quota: draft.quota,
          sold: 0,
          image: images[0] ?? draft.image,
          images,
          weightKg: draft.weightKg,
          badge: draft.badge?.trim() || undefined,
          isActive: draft.isActive,
          variants,
          updatedAt: new Date().toISOString(),
        };
        return appendAudit(
          { ...current, items: [...current.items, item] },
          {
            action: "item.create",
            entity: "item",
            entityId: item.id,
            summary: `Tambah item baru "${item.name}" pada trip ${trip?.title ?? item.tripId}.`,
            diff: { name: item.name, priceIdr: item.priceIdr, quota: item.quota },
          },
        );
      });
      notify("Item baru ditambahkan ke katalog.");
      return id;
    },
    [notify],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<Item>) => {
      setState((current) => {
        const items = current.items.map((item) => {
          if (item.id !== id) return item;
          const nextTrip = current.trips.find((trip) => trip.id === (patch.tripId ?? item.tripId));
          const quota = Math.max(patch.quota ?? item.quota, item.sold);
          const images = (patch.images ?? item.images ?? [item.image]).filter(Boolean);
          return {
            ...item,
            ...patch,
            image: images[0] ?? patch.image ?? item.image,
            images,
            quota,
            country: nextTrip?.country ?? item.country,
            countryCode: nextTrip?.countryCode ?? item.countryCode,
            flag: nextTrip?.flag ?? item.flag,
            city: nextTrip?.city ?? item.city,
            updatedAt: new Date().toISOString(),
          };
        });
        return appendAudit(
          { ...current, items },
          {
            action: "item.update",
            entity: "item",
            entityId: id,
            summary: `Perbarui item "${current.items.find((item) => item.id === id)?.name ?? id}".`,
            diff: { changed: Object.keys(patch) },
          },
        );
      });
      notify("Item diperbarui.");
    },
    [notify],
  );

  const toggleItemActive = useCallback(
    (id: string) => {
      setState((current) => {
        const target = current.items.find((item) => item.id === id);
        if (!target) return current;
        const items = current.items.map((item) =>
          item.id === id ? { ...item, isActive: !item.isActive, updatedAt: new Date().toISOString() } : item,
        );
        return appendAudit(
          { ...current, items },
          {
            action: "item.toggle",
            entity: "item",
            entityId: id,
            summary: `${target.isActive ? "Nonaktifkan" : "Aktifkan"} item "${target.name}".`,
            diff: { isActive: { from: target.isActive, to: !target.isActive } },
          },
        );
      });
      notify("Status item diperbarui.");
    },
    [notify],
  );

  const duplicateItem = useCallback(
    (id: string) => {
      const newId = randomId("itm");
      setState((current) => {
        const source = current.items.find((item) => item.id === id);
        if (!source) return current;
        const baseSlug = `${source.slug}-copy`;
        let slug = baseSlug;
        let suffix = 2;
        while (current.items.some((item) => item.slug === slug)) {
          slug = `${baseSlug}-${suffix}`;
          suffix += 1;
        }
        const copy: Item = {
          ...clone(source),
          id: newId,
          slug,
          name: `${source.name} (Copy)`,
          isActive: false,
          sold: 0,
          deletedAt: undefined,
          variants: source.variants.map((variant) => ({ ...variant, id: randomId("var"), sold: 0 })),
          updatedAt: new Date().toISOString(),
        };
        return appendAudit(
          { ...current, items: [...current.items, copy] },
          {
            action: "item.duplicate",
            entity: "item",
            entityId: copy.id,
            summary: `Duplikasi item "${source.name}" menjadi draft nonaktif.`,
          },
        );
      });
      notify("Item diduplikasi sebagai draft nonaktif.");
      return newId;
    },
    [notify],
  );

  const softDeleteItem = useCallback(
    (id: string) => {
      setState((current) => {
        const target = current.items.find((item) => item.id === id);
        if (!target) return current;
        const items = current.items.map((item) =>
          item.id === id
            ? { ...item, isActive: false, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
            : item,
        );
        return appendAudit(
          { ...current, items },
          {
            action: "item.delete",
            entity: "item",
            entityId: id,
            summary: `Soft-delete item "${target.name}". Riwayat order tetap tersimpan.`,
          },
        );
      });
      notify("Item dihapus dari katalog.", "Order historis tetap aman karena memakai snapshot.");
    },
    [notify],
  );

  const bulkUpdateItems = useCallback(
    (ids: string[], patch: Partial<Item>) => {
      const idSet = new Set(ids);
      setState((current) => {
        const items = current.items.map((item) => {
          if (!idSet.has(item.id)) return item;
          const nextTrip = current.trips.find((trip) => trip.id === (patch.tripId ?? item.tripId));
          return {
            ...item,
            ...patch,
            quota: Math.max(patch.quota ?? item.quota, item.sold),
            country: nextTrip?.country ?? item.country,
            countryCode: nextTrip?.countryCode ?? item.countryCode,
            flag: nextTrip?.flag ?? item.flag,
            city: nextTrip?.city ?? item.city,
            updatedAt: new Date().toISOString(),
          };
        });
        return appendAudit(
          { ...current, items },
          {
            action: "item.bulk_update",
            entity: "item",
            entityId: ids.join(","),
            summary: `Bulk update ${ids.length} item.`,
            diff: { ids, changed: Object.keys(patch) },
          },
        );
      });
      notify(`${ids.length} item diperbarui.`);
    },
    [notify],
  );

  const createTrip = useCallback(
    (draft: TripDraft) => {
      const id = randomId("trp");
      setState((current) => {
        const trip: Trip = { id, ...draft };
        const trips = draft.isFeatured
          ? current.trips.map((entry) => ({ ...entry, isFeatured: false }))
          : current.trips;
        return appendAudit(
          { ...current, trips: [...trips, trip] },
          {
            action: "trip.create",
            entity: "trip",
            entityId: id,
            summary: `Buat trip baru "${trip.title}" (${trip.code}).`,
          },
        );
      });
      notify("Trip baru dibuat.");
      return id;
    },
    [notify],
  );

  const updateTrip = useCallback(
    (id: string, patch: Partial<Trip>) => {
      setState((current) => {
        const previous = current.trips.find((trip) => trip.id === id);
        const nextEtaMin = patch.etaMin ?? previous?.etaMin ?? new Date().toISOString();
        const nextEtaMax = patch.etaMax ?? previous?.etaMax ?? new Date().toISOString();
        const etaChanged =
          Boolean(previous) &&
          ((patch.etaMin !== undefined && patch.etaMin !== previous?.etaMin) ||
            (patch.etaMax !== undefined && patch.etaMax !== previous?.etaMax));
        let trips = current.trips.map((trip) =>
          trip.id === id ? { ...trip, ...patch } : trip,
        );
        if (patch.isFeatured) {
          trips = trips.map((trip) =>
            trip.id === id ? trip : { ...trip, isFeatured: false },
          );
        }
        const items = current.items.map((item) => {
          if (item.tripId !== id) return item;
          const nextTrip = trips.find((trip) => trip.id === id);
          return nextTrip
            ? {
                ...item,
                country: nextTrip.country,
                countryCode: nextTrip.countryCode,
                flag: nextTrip.flag,
                city: nextTrip.city,
              }
            : item;
        });
        const orders = etaChanged
          ? current.orders.map((order) =>
              order.tripId === id && !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status)
                ? appendEvent(
                    order,
                    "eta",
                    "Estimasi Tiba Diperbarui",
                    `ETA baru ${formatDateRange(nextEtaMin, nextEtaMax)}. Perubahan ini tercatat di timeline.`,
                    "Nadya Pratiwi",
                  )
                : order,
            )
          : current.orders;
        return appendAudit(
          { ...current, trips, items, orders },
          {
            action: "trip.update",
            entity: "trip",
            entityId: id,
            summary: `Perbarui trip "${current.trips.find((trip) => trip.id === id)?.title ?? id}".${etaChanged ? ` ETA baru ${formatDateRange(nextEtaMin, nextEtaMax)}.` : ""}`,
            diff: { changed: Object.keys(patch), etaChanged },
          },
        );
      });
      notify("Trip diperbarui.");
    },
    [notify],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setState((current) =>
        appendAudit(
          { ...current, settings: { ...current.settings, ...patch } },
          {
            action: "settings.update",
            entity: "settings",
            entityId: "global",
            summary: "Perbarui konfigurasi global TitipGo.",
            diff: patch as Record<string, unknown>,
          },
        ),
      );
      notify("Pengaturan disimpan.", "Nilai baru berlaku untuk order dan permintaan berikutnya.");
    },
    [notify],
  );

  const decideRequest = useCallback(
    (
      orderCode: string,
      requestId: string,
      input: {
        status: "approved" | "rejected";
        decision: string;
        refundAmount?: number;
        deduction?: number;
        executeRefund?: boolean;
        refundProofName?: string;
      },
    ) => {
      setState((current) => {
        let releasedItems = current.items;
        let lastSummary = "";
        const orders = current.orders.map((order) => {
          if (order.code !== orderCode) return order;
          const request = order.requests.find((entry) => entry.id === requestId);
          if (!request || request.status !== "open") return order;
          const now = new Date().toISOString();
          const requestLine = order.items.find((item) => item.id === request.orderItemId);
          const maxRefund =
            request.type === "claim"
              ? (requestLine?.unitPriceIdr ?? 0) * (requestLine?.qty ?? 0)
              : order.total;
          const approvedRefund =
            input.status === "approved"
              ? Math.min(
                  Math.max(
                    0,
                    input.refundAmount ??
                      (request.type === "cancel" ? order.total - (input.deduction ?? 0) : maxRefund),
                  ),
                  maxRefund,
                )
              : undefined;
          const requests = order.requests.map((entry) =>
            entry.id === requestId
              ? {
                  ...entry,
                  status: input.status,
                  decision: input.decision,
                  refundAmount: approvedRefund,
                  deduction: input.deduction,
                  decidedAt: now,
                  decidedBy: "Nadya Pratiwi",
                }
              : entry,
          );
          let status: Order["status"] = order.status;
          let refund = order.refund;
          let eventType: Order["events"][number]["type"] = "claim";
          let eventTitle = "";

          if (request.type === "cancel") {
            eventType = "cancelled";
            if (input.status === "approved") {
              eventTitle = "Permintaan Pembatalan Disetujui";
              if (order.status === "PENDING_PAYMENT") {
                status = "CANCELLED";
                releasedItems = releaseStock(releasedItems, order.items);
              } else {
                status = input.executeRefund ? "REFUNDED" : "REFUND_PENDING";
                refund = {
                  amount: approvedRefund ?? Math.max(0, order.total - (input.deduction ?? 0)),
                  deduction: input.deduction,
                  status: input.executeRefund ? "executed" : "pending",
                  requestedAt: now,
                  executedAt: input.executeRefund ? now : undefined,
                  executedBy: input.executeRefund ? "Nadya Pratiwi" : undefined,
                  proofName: input.refundProofName,
                  note: input.decision,
                };
                releasedItems = releaseStock(
                  releasedItems,
                  order.items.filter((item) => item.fulfillmentStatus === "pending"),
                );
              }
              lastSummary = `Pembatalan #${orderCode} disetujui${input.executeRefund ? " dan refund dieksekusi" : ""}.`;
            } else {
              eventTitle = "Permintaan Pembatalan Ditolak";
              lastSummary = `Pembatalan #${orderCode} ditolak.`;
            }
          } else {
            eventType = "claim";
            if (input.status === "approved") {
              eventTitle = "Klaim Disetujui";
              refund = {
                amount: approvedRefund ?? 0,
                deduction: input.deduction,
                status: input.executeRefund ? "executed" : "pending",
                requestedAt: now,
                executedAt: input.executeRefund ? now : undefined,
                executedBy: input.executeRefund ? "Nadya Pratiwi" : undefined,
                proofName: input.refundProofName,
                note: input.decision,
              };
              if (input.executeRefund) {
                status = "COMPLETED";
              }
              lastSummary = `Klaim #${orderCode} disetujui${input.executeRefund ? " dan refund dieksekusi" : ""}.`;
            } else {
              eventTitle = "Klaim Ditolak";
              lastSummary = `Klaim #${orderCode} ditolak.`;
            }
          }

          return appendEvent(
            { ...order, status, requests, refund },
            eventType,
            eventTitle,
            `${input.decision}${approvedRefund ? ` · Refund ${formatIDR(approvedRefund)}` : ""}`,
            "Nadya Pratiwi",
          );
        });

        return appendAudit(
          { ...current, items: releasedItems, orders },
          {
            action: input.status === "approved" ? "request.approve" : "request.reject",
            entity: "request",
            entityId: requestId,
            summary: lastSummary || `Keputusan request ${requestId} pada order #${orderCode}.`,
            diff: { orderCode, status: input.status, refundAmount: input.refundAmount, deduction: input.deduction },
          },
        );
      });
      notify(
        input.status === "approved" ? "Permintaan disetujui." : "Permintaan ditolak.",
        input.status === "approved" ? "Order dan refund telah diperbarui." : "Buyer dapat melihat alasan keputusan di halaman tracking.",
      );
    },
    [notify],
  );

  const executeRefund = useCallback(
    (orderCode: string, proofName?: string, note?: string) => {
      setState((current) => {
        const orders = current.orders.map((order) => {
          if (order.code !== orderCode || !order.refund || order.refund.status === "executed") return order;
          const nextStatus: Order["status"] =
            order.status === "REFUND_PENDING"
              ? "REFUNDED"
              : order.status === "DELIVERED"
                ? "COMPLETED"
                : order.status;
          return appendEvent(
            {
              ...order,
              status: nextStatus,
              refund: {
                ...order.refund,
                status: "executed",
                executedAt: new Date().toISOString(),
                executedBy: "Nadya Pratiwi",
                proofName: proofName ?? order.refund.proofName,
                note: note ?? order.refund.note,
              },
            },
            "completed",
            "Refund Dieksekusi",
            `Refund ${formatIDR(order.refund.amount)} ditransfer ke rekening buyer${proofName ? ` · bukti ${proofName}` : ""}.`,
            "Nadya Pratiwi",
          );
        });
        return appendAudit(
          { ...current, orders },
          {
            action: "refund.execute",
            entity: "refund",
            entityId: orderCode,
            summary: `Eksekusi refund untuk order #${orderCode}.`,
            diff: { proofName, note },
          },
        );
      });
      notify("Refund ditandai sudah ditransfer.", "Refund tidak dapat dieksekusi dua kali.");
    },
    [notify],
  );

  const sweepAutomation = useCallback(() => {
    setState((current) => {
      const now = new Date();
      let items = current.items;
      let next: AppState = { ...current };
      let changed = false;

      const orders = current.orders.map((order) => {
        if (
          order.status === "PENDING_PAYMENT" &&
          new Date(order.expiresAt).getTime() < now.getTime()
        ) {
          changed = true;
          items = releaseStock(items, order.items);
          next = appendAudit(
            { ...next, items, orders: next.orders },
            {
              action: "order.expired",
              entity: "system",
              entityId: order.code,
              summary: `Order #${order.code} otomatis EXPIRED karena melewati batas pembayaran. Kuota dikembalikan.`,
              actorId: "system",
              actorName: "System Otomatis",
            },
          );
          return appendEvent(
            { ...order, status: "EXPIRED" },
            "cancelled",
            "Order Kedaluwarsa",
            "Batas waktu pembayaran 24 jam terlampaui. Kuota bagasi otomatis dikembalikan ke etalase.",
            "System Otomatis",
          );
        }

        if (order.status === "DELIVERED" && order.shipment.deliveredAt) {
          const hasOpenClaim = order.requests.some((request) => request.status === "open");
          const hasPendingRefund = order.refund?.status === "pending";
          const claimDeadline =
            new Date(order.shipment.deliveredAt).getTime() + current.settings.claimWindowHours * 3_600_000;
          if (!hasOpenClaim && !hasPendingRefund && claimDeadline < now.getTime()) {
            changed = true;
            next = appendAudit(
              { ...next, orders: next.orders },
              {
                action: "order.auto_complete",
                entity: "system",
                entityId: order.code,
                summary: `Order #${order.code} otomatis COMPLETED setelah jendela klaim ${current.settings.claimWindowHours} jam berakhir.`,
                actorId: "system",
                actorName: "System Otomatis",
              },
            );
            return appendEvent(
              { ...order, status: "COMPLETED", completedAt: now.toISOString() },
              "completed",
              "Order Selesai Otomatis",
              "Jendela klaim berakhir tanpa klaim aktif. Order ditutup otomatis.",
              "System Otomatis",
            );
          }
        }
        return order;
      });

      if (!changed) return current;
      return { ...next, items, orders };
    });
  }, []);

  const saveAddress = useCallback((address: Address) => {
    setState((current) =>
      current.currentUserId
        ? { ...current, addresses: { ...current.addresses, [current.currentUserId]: address } }
        : current,
    );
  }, []);

  const updateProfile = useCallback(
    (patch: { name?: string; phone?: string }) => {
      setState((current) => {
        if (!current.currentUserId) return current;
        const users = current.users.map((entry) =>
          entry.id === current.currentUserId
            ? {
                ...entry,
                name: patch.name?.trim() || entry.name,
                phone: patch.phone?.trim() || entry.phone,
              }
            : entry,
        );
        return { ...current, users };
      });
      notify("Profil diperbarui.");
    },
    [notify],
  );

  const resetDemo = useCallback(() => {
    setState(clone(SEED_STATE));
    setCartOpen(false);
    setAuthOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("titipgo-demo-state-v1");
    } catch {
      // ignore
    }
    notify("Data demo direset ke kondisi awal.");
  }, [notify]);

  useEffect(() => {
    if (!hydrated) return;
    sweepAutomation();
    const timer = setInterval(() => sweepAutomation(), 60_000);
    return () => clearInterval(timer);
  }, [hydrated, sweepAutomation]);

  const value: JastipContextValue = {
    state,
    hydrated,
    user,
    tripById,
    itemById,
    cartLines,
    cartCount,
    cartSubtotal,
    cartFee,
    cartTotal,
    cartIssues,
    cartOpen,
    setCartOpen,
    authOpen,
    authMode,
    setAuthMode,
    openAuth,
    closeAuth,
    signIn,
    signUp,
    signOut,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    createOrders,
    submitPayment,
    confirmPayment,
    rejectPayment,
    setFulfillmentByItem,
    updateOrderItemActual,
    allocateShortage,
    setOrderStatus,
    bulkSetOrderStatus,
    setShipping,
    markShipped,
    markDelivered,
    setTripInTransit,
    requestCancellation,
    submitClaim,
    revokeReceipt,
    createItem,
    updateItem,
    toggleItemActive,
    duplicateItem,
    softDeleteItem,
    bulkUpdateItems,
    createTrip,
    updateTrip,
    updateSettings,
    decideRequest,
    executeRefund,
    sweepAutomation,
    updateProfile,
    saveAddress,
    resetDemo,
    toast,
    notify,
  };

  return <JastipContext.Provider value={value}>{children}</JastipContext.Provider>;
}

export function useJastip(): JastipContextValue {
  const context = useContext(JastipContext);
  if (!context) throw new Error("useJastip must be used within JastipProvider");
  return context;
}

export function ordersForUser(state: AppState, userId: string | null): Order[] {
  if (!userId) return [];
  return state.orders
    .filter((order) => order.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function activeOrderCount(state: AppState, userId: string | null): number {
  return ordersForUser(state, userId).filter(
    (order) => !["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(order.status),
  ).length;
}

export function paymentFor(order: Order, type: PaymentType): Payment | undefined {
  return order.payments.find((payment) => payment.type === type);
}
