import "dotenv/config";

export const apiUrl = process.env.TEST_API_URL ?? "http://127.0.0.1:3000";
const apiKey = process.env.API_KEY ?? "";

if (!apiKey) {
  throw new Error("Set API_KEY in .env before running API integration tests.");
}

export async function apiRequest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set("content-type", "application/json");
  if (init.method && init.method !== "GET") headers.set("x-api-key", apiKey);

  return fetch(`${apiUrl}${path}`, { ...init, headers });
}

export async function createCustomerFixture(name = "Order Test Customer") {
  const response = await apiRequest("/customers", {
    method: "POST",
    body: JSON.stringify({
      name,
      email: `order-test-${crypto.randomUUID()}@example.test`,
    }),
  });
  const body = await response.json();
  if (response.status !== 201) {
    throw new Error(
      `Could not create fixture customer (${response.status}): ${JSON.stringify(body)}`,
    );
  }
  return body.data;
}

export async function createOrderFixture() {
  const customer = await createCustomerFixture();
  const response = await apiRequest("/orders", {
    method: "POST",
    body: JSON.stringify({
      customerId: customer.id,
      items: [{ product: "Test shirt", quantity: 1, price: 25 }],
    }),
  });
  const body = await response.json();
  if (response.status !== 201) {
    throw new Error(
      `Could not create fixture order (${response.status}): ${JSON.stringify(body)}`,
    );
  }

  return { customer, order: body.data };
}
