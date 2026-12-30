import { describe, expect, it } from "vitest";
import { apiRequest, createOrderFixture } from "./helpers";

describe("order delete API", () => {
  it("deletes an order", async () => {
    const { order } = await createOrderFixture();
    const response = await apiRequest(`/orders/${order.id}`, {
      method: "DELETE",
    });

    expect(response.status).toBe(204);

    const getResponse = await apiRequest(`/orders/${order.id}`);
    const body = await getResponse.json();
    expect(getResponse.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});
