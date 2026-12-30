import { describe, expect, it } from "vitest";
import { apiRequest, createCustomerFixture } from "./helpers";

describe("order idempotency API", () => {
  it("replays the response for the same key and same body", async () => {
    const customer = await createCustomerFixture();
    const payload = {
      customerId: customer.id,
      items: [{ product: "Idempotent scarf", quantity: 1, price: 45 }],
    };
    const key = `same-body-${crypto.randomUUID()}`;
    const first = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    const firstBody = await first.json();
    const replay = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    const replayBody = await replay.json();

    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(replayBody.data.id).toBe(firstBody.data.id);
  });

  it("rejects the same key with a different body", async () => {
    const customer = await createCustomerFixture();
    const key = `different-body-${crypto.randomUUID()}`;
    const first = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({
        customerId: customer.id,
        items: [{ product: "First product", quantity: 1, price: 10 }],
      }),
    });
    expect(first.status).toBe(201);

    const replay = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({
        customerId: customer.id,
        items: [{ product: "Different product", quantity: 1, price: 10 }],
      }),
    });
    const body = await replay.json();

    expect(replay.status).toBe(409);
    expect(body.error.code).toBe("IDEMPOTENCY_KEY_REUSED");
  });

  it("creates separate orders for different keys with the same body", async () => {
    const customer = await createCustomerFixture();
    const payload = {
      customerId: customer.id,
      items: [{ product: "Same body product", quantity: 1, price: 20 }],
    };
    const first = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": `key-one-${crypto.randomUUID()}` },
      body: JSON.stringify(payload),
    });
    const firstBody = await first.json();
    const second = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": `key-two-${crypto.randomUUID()}` },
      body: JSON.stringify(payload),
    });
    const secondBody = await second.json();

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(secondBody.data.id).not.toBe(firstBody.data.id);
  });

  it("creates separate orders for different keys with different bodies", async () => {
    const customer = await createCustomerFixture();
    const first = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": `different-key-a-${crypto.randomUUID()}` },
      body: JSON.stringify({
        customerId: customer.id,
        items: [{ product: "Product A", quantity: 1, price: 20 }],
      }),
    });
    const firstBody = await first.json();
    const second = await apiRequest("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": `different-key-b-${crypto.randomUUID()}` },
      body: JSON.stringify({
        customerId: customer.id,
        items: [{ product: "Product B", quantity: 2, price: 35 }],
      }),
    });
    const secondBody = await second.json();

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(secondBody.data.id).not.toBe(firstBody.data.id);
  });
});
