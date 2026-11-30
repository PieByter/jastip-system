import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeOrderTotals,
  flagFromCountryCode,
  resolveUnitPrice,
} from "./pricing";

test("computeOrderTotals memakai fee default per baris", () => {
  const totals = computeOrderTotals({
    lines: [
      { unitPriceIdr: 100_000, qty: 1 },
      { unitPriceIdr: 50_000, qty: 2 },
    ],
    defaultFeePct: 10,
    uniqueCode: 123,
  });

  assert.equal(totals.subtotal, 200_000);
  assert.equal(totals.feeTotal, 20_000);
  assert.equal(totals.total, 220_123);
});

test("computeOrderTotals mendukung fee flat dan override per baris", () => {
  const totals = computeOrderTotals({
    lines: [
      {
        unitPriceIdr: 100_000,
        qty: 2,
        fee: { type: "flat", value: 5_000 },
      },
      {
        unitPriceIdr: 50_000,
        qty: 1,
        fee: { type: "percentage", value: 20 },
      },
    ],
    defaultFeePct: 10,
    uniqueCode: 999,
  });

  assert.equal(totals.subtotal, 250_000);
  assert.equal(totals.feeTotal, 20_000);
  assert.equal(totals.total, 270_999);
});

test("unique code dibatasi 0..999", () => {
  const totals = computeOrderTotals({
    lines: [{ unitPriceIdr: 1_000, qty: 1 }],
    defaultFeePct: 0,
    uniqueCode: 5000,
  });

  assert.equal(totals.uniqueCode, 999);
  assert.equal(totals.total, 1_999);
});

test("resolveUnitPrice memakai override varian", () => {
  assert.equal(resolveUnitPrice(100_000, 120_000), 120_000);
  assert.equal(resolveUnitPrice(100_000, null), 100_000);
  assert.equal(resolveUnitPrice(100_000, undefined), 100_000);
});

test("flagFromCountryCode menghasilkan emoji", () => {
  assert.equal(flagFromCountryCode("JP"), "🇯🇵");
  assert.equal(flagFromCountryCode("id"), "🇮🇩");
  assert.equal(flagFromCountryCode("XXX"), "🌏");
});
