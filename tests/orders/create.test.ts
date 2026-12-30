import { describe, expect, it } from "vitest";
import { apiRequest } from "./helpers";

describe("order create API", () => {
  it("creates an order with a customer and line items", async () => {
    const customerResponse = await apiRequest("/customers", {
      method: "POST",
      body: JSON.stringify({
        name: "Order Create Customer",
        email: `order-create-${crypto.randomUUID()}@example.test`,
      }),
    });
    const customerBody = await customerResponse.json();
    expect(customerResponse.status).toBe(201);

    const response = await apiRequest("/orders", {
      method: "POST",
      body: JSON.stringify({
        customerId: customerBody.data.id,
        items: [
          { product: "Silk scarf", quantity: 2, price: 49.5 },
          { product: "Cotton tote", quantity: 1, price: 18 },
        ],
      }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.data.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(body.data.status).toBe("pending");
    expect(body.data.customer.id).toBe(customerBody.data.id);
    expect(body.data.items).toHaveLength(2);
    expect(body.data.createdAt).toBeTruthy();
    expect(body.data.updatedAt).toBeTruthy();
  });
});
