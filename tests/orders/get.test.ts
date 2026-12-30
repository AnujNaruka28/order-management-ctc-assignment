import { describe, expect, it } from "vitest";
import { apiRequest, createOrderFixture } from "./helpers";

describe("order get API", () => {
  it("returns a list of orders", async () => {
    const response = await apiRequest("/orders");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(0);
  });

  it("returns a single order by UUID", async () => {
    const { order } = await createOrderFixture();
    const response = await apiRequest(`/orders/${order.id}`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.id).toBe(order.id);
    expect(body.data.customer.id).toBe(order.customer.id);
    expect(body.data.items[0].product).toBe("Test shirt");
  });
});
