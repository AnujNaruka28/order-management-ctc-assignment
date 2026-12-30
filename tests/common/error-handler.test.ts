import express from "express";
import { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { asyncHandler } from "../../src/common/async-handler";
import { errorHandler } from "../../src/common/error-handler";
describe("unexpected API errors", () => {
  let server: ReturnType<express.Application["listen"]>;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.get(
      "/unexpected",
      asyncHandler(async () => {
        throw new Error("internal detail should not be returned");
      }),
    );
    app.use(errorHandler);

    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });

  it("returns a generic 500 response for an unexpected error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const response = await fetch(`${baseUrl}/unexpected`);
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body.error.code).toBe("INTERNAL_ERROR");
      expect(body.error.message).toBe("Unexpected server error.");
      expect(JSON.stringify(body)).not.toContain("internal detail");
    } finally {
      log.mockRestore();
    }
  });
});
