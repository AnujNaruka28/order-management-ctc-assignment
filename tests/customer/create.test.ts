import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";

const apiUrl = process.env.TEST_API_URL ?? "http://127.0.0.1:3000";
const apiKey = process.env.API_KEY;

async function createCustomer(body: unknown) {
  return fetch(`${apiUrl}/customers`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey ?? "",
    },
    body: JSON.stringify(body),
  });
}

describe("customer create API", () => {
  beforeAll(() => {
    if (!apiKey) {
      throw new Error(
        "Set API_KEY in .env before running customer integration tests.",
      );
    }
  });

  it("rejects a request when no customer data is sent", async () => {
    const response = await createCustomer({});
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns the handled duplicate email error", async () => {
    const email = `duplicate-${crypto.randomUUID()}@example.test`;
    const customer = { name: "Duplicate Test", email };

    expect((await createCustomer(customer)).status).toBe(201);

    const response = await createCustomer(customer);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error.code).toBe("EMAIL_EXISTS");
  });

  it("creates a customer successfully", async () => {
    const customer = {
      name: "Vitest Customer",
      email: `created-${crypto.randomUUID()}@example.test`,
    };

    const response = await createCustomer(customer);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.data.id).toBeTruthy();
    expect(body.data.name).toBe(customer.name);
    expect(body.data.email).toBe(customer.email);
  });
});
