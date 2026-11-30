/**
 * Satu-satunya tempat perhitungan harga. Dipakai server action dan (nanti)
 * preview checkout. Jangan menduplikasi rumus di komponen UI.
 */

export type FeeRule = {
  type: "percentage" | "flat";
  value: number;
} | null;

export type PricedLine = {
  unitPriceIdr: number;
  qty: number;
  fee?: FeeRule;
};

export type OrderTotals = {
  subtotal: number;
  feeTotal: number;
  uniqueCode: number;
  total: number;
};

export function resolveUnitPrice(
  basePriceIdr: number,
  variantOverrideIdr?: number | null,
): number {
  return variantOverrideIdr ?? basePriceIdr;
}

function lineFee(line: PricedLine, defaultFeePct: number): number {
  const base = line.unitPriceIdr * line.qty;

  if (!line.fee) {
    return (base * defaultFeePct) / 100;
  }

  if (line.fee.type === "flat") {
    return line.fee.value * line.qty;
  }

  return (base * line.fee.value) / 100;
}

/**
 * Fee dihitung per baris, lalu dibulatkan sekali di level order.
 * `uniqueCode` adalah 3 digit rekonsiliasi transfer manual.
 */
export function computeOrderTotals(input: {
  lines: PricedLine[];
  defaultFeePct: number;
  uniqueCode: number;
}): OrderTotals {
  const subtotal = input.lines.reduce(
    (sum, line) => sum + line.unitPriceIdr * line.qty,
    0,
  );
  const feeRaw = input.lines.reduce(
    (sum, line) => sum + lineFee(line, input.defaultFeePct),
    0,
  );
  const feeTotal = Math.round(feeRaw);
  const uniqueCode = Math.max(0, Math.min(999, Math.round(input.uniqueCode)));

  return {
    subtotal,
    feeTotal,
    uniqueCode,
    total: subtotal + feeTotal + uniqueCode,
  };
}

export function generateUniqueCode(): number {
  return 100 + Math.floor(Math.random() * 900);
}

/**
 * Kode order human-readable. Suffix acak 6 karakter membuat tabrakan sangat
 * kecil; unique index `orders_code_uq` tetap menjadi pengaman terakhir.
 */
export function generateOrderCode(tripCode: string): string {
  const prefix = tripCode.split("-")[0]?.slice(0, 3).toUpperCase() || "TRP";
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `TITIP-${prefix}-${suffix}`;
}

export function flagFromCountryCode(countryCode: string): string {
  const code = countryCode.trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(code)) {
    return "🌏";
  }

  return [...code]
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

export function totalWeightKg(
  lines: Array<{ weightKg: number; qty: number }>,
): number {
  return lines.reduce((sum, line) => sum + line.weightKg * line.qty, 0);
}
