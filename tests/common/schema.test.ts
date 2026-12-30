import test from "node:test";
import assert from "node:assert/strict";
import { customerInputSchema } from "../../src/modules/customers/customer.dto";
import {
  idempotencyKeySchema,
  idSchema,
  orderCreateSchema,
  orderUpdateSchema,
} from "../../src/modules/orders/order.dto";
test("customer validates and normalizes email", () => {
  const result = customerInputSchema.parse({
    name: "  Asha  ",
    email: "ASHA@example.com",
  });
  assert.deepEqual(result, { name: "Asha", email: "asha@example.com" });
});
test("customer rejects malformed email and unknown fields", () => {
  assert.equal(
    customerInputSchema.safeParse({ name: "Asha", email: "bad" }).success,
    false,
  );
  assert.equal(
    customerInputSchema.safeParse({
      name: "Asha",
      email: "a@b.com",
      admin: true,
    }).success,
    false,
  );
});
test("order create requires positive quantity and at least one item", () => {
  const base = {
    customerId: "550e8400-e29b-41d4-a716-446655440000",
    items: [{ product: "Dress", quantity: 2, price: 24.5 }],
  };
  assert.equal(orderCreateSchema.safeParse(base).success, true);
  assert.equal(
    orderCreateSchema.safeParse({
      ...base,
      items: [{ ...base.items[0], quantity: 0 }],
    }).success,
    false,
  );
  assert.equal(
    orderCreateSchema.safeParse({ ...base, items: [] }).success,
    false,
  );
});
test("order update restricts status to known values", () => {
  const base = {
    customerId: "550e8400-e29b-41d4-a716-446655440000",
    items: [{ product: "Dress", quantity: 1, price: 2 }],
    status: "paid",
  };
  assert.equal(orderUpdateSchema.safeParse(base).success, true);
  assert.equal(
    orderUpdateSchema.safeParse({ ...base, status: "lost" }).success,
    false,
  );
});
test("ids must be valid UUIDs", () => {
  assert.equal(
    idSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success,
    true,
  );
  assert.equal(idSchema.safeParse("12").success, false);
  assert.equal(idSchema.safeParse("not-a-uuid").success, false);
});

test("idempotency key must be 8-128 characters", () => {
  assert.equal(idempotencyKeySchema.safeParse("order-key-123").success, true);
  assert.equal(idempotencyKeySchema.safeParse("short").success, false);
  assert.equal(idempotencyKeySchema.safeParse("x".repeat(129)).success, false);
});
