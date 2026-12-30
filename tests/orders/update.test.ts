import { describe, expect, it } from "vitest";
import { apiRequest, createOrderFixture } from "./helpers";

describe("order update and cancel API", () => {
  it("updates order details and status", async () => {
    const { customer, order } = await createOrderFixture();
    const response = await apiRequest(`/orders/${order.id}`, {
      method: "PUT",
      body: JSON.stringify({
        customerId: customer.id,
        status: "paid",
        items: [{ product: "Updated test shirt", quantity: 2, price: 30 }],
      }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.status).toBe("paid");
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].product).toBe("Updated test shirt");
  });

  it("cancels an order", async () => {
    const { order } = await createOrderFixture();
    const response = await apiRequest(`/orders/${order.id}/cancel`, {
      method: "POST",
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.id).toBe(order.id);
    expect(body.data.status).toBe("cancelled");
  });
});
