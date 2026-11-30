import assert from "node:assert/strict";
import { test } from "node:test";
import { canTransition, currentStepIndex } from "./status";

test("transisi bahagia mengikuti state machine", () => {
  assert.equal(canTransition("PENDING_PAYMENT", "PAYMENT_SUBMITTED"), true);
  assert.equal(canTransition("PAYMENT_SUBMITTED", "PAID"), true);
  assert.equal(canTransition("PAID", "PURCHASING"), true);
  assert.equal(canTransition("ARRIVED", "READY_TO_HANDOVER"), true);
  assert.equal(canTransition("READY_TO_HANDOVER", "SHIPPED"), true);
  assert.equal(canTransition("SHIPPED", "DELIVERED"), true);
  assert.equal(canTransition("DELIVERED", "COMPLETED"), true);
});

test("transisi terlarang ditolak", () => {
  assert.equal(canTransition("PENDING_PAYMENT", "PAID"), false);
  assert.equal(canTransition("PENDING_PAYMENT", "SHIPPED"), false);
  assert.equal(canTransition("COMPLETED", "PAID"), false);
  assert.equal(canTransition("REFUNDED", "PAID"), false);
  assert.equal(canTransition("SHIPPED", "CANCELLED"), false);
});

test("step index untuk tracking", () => {
  assert.equal(currentStepIndex("PENDING_PAYMENT"), 0);
  assert.equal(currentStepIndex("PAID"), 1);
  assert.equal(currentStepIndex("IN_TRANSIT"), 3);
  assert.equal(currentStepIndex("AWAITING_SHIPPING_PAYMENT"), 5);
  assert.equal(currentStepIndex("COMPLETED"), 7);
  assert.equal(currentStepIndex("EXPIRED"), 0);
});
