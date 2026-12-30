import { createHash } from "node:crypto";
import { PoolClient } from "pg";
import { pool } from "../../config/database";
import { AppError, ErrorCode } from "../../util/app-error";
import { OrderCreateInput, OrderUpdateInput } from "./order.dto";
import {
  customerExists,
  deleteOrderItems,
  findIdempotencyRecord,
  findOrderRow,
  insertIdempotencyRecord,
  insertOrder,
  insertOrderItem,
  listOrderRows,
  lockOrder,
  markOrderCancelled,
  removeOrder,
  replaceOrder,
} from "./order.queries";

const toOrder = (row: Record<string, unknown>) => ({
  id: row.id,
  customer: {
    id: row.customer_id,
    name: row.customer_name,
    email: row.customer_email,
  },
  status: row.status,
  items: row.items,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

async function inClient<T>(callback: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    return await callback(client);
  } finally {
    client.release();
  }
}

function requestHash(input: OrderCreateInput) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

async function replayIdempotentResponse(key: string, hash: string) {
  return inClient(async (client) => {
    const record = await findIdempotencyRecord(client, key);
    if (!record) return null;
    if (record.request_hash !== hash) {
      throw new AppError(
        409,
        ErrorCode.IDEMPOTENCY_KEY_REUSED,
        "This idempotency key was already used with a different order request.",
      );
    }
    return record.response;
  });
}

export async function listOrders() {
  return inClient(async (client) => (await listOrderRows(client)).map(toOrder));
}

export async function getOrder(id: string) {
  return inClient(async (client) => {
    const row = await findOrderRow(client, id);
    return row ? toOrder(row) : null;
  });
}

export async function createOrder(
  input: OrderCreateInput,
  idempotencyKey?: string,
) {
  const hash = idempotencyKey ? requestHash(input) : undefined;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (idempotencyKey && hash) {
      const record = await findIdempotencyRecord(client, idempotencyKey);
      if (record) {
        if (record.request_hash !== hash) {
          throw new AppError(
            409,
            ErrorCode.IDEMPOTENCY_KEY_REUSED,
            "This idempotency key was already used with a different order request.",
          );
        }
        await client.query("COMMIT");
        return record.response;
      }
    }

    if (!(await customerExists(client, input.customerId))) {
      throw new AppError(404, ErrorCode.CUSTOMER_NOT_FOUND, "Customer not found.");
    }
    const id = await insertOrder(client, input.customerId);
    for (const item of input.items) await insertOrderItem(client, id, item);
    const row = await findOrderRow(client, id);
    const response = row ? toOrder(row) : null;

    if (idempotencyKey && hash && response) {
      await insertIdempotencyRecord(client, idempotencyKey, hash, response);
    }
    await client.query("COMMIT");
    return response;
  } catch (error) {
    await client.query("ROLLBACK");
    if (idempotencyKey && hash && (error as { code?: string }).code === "23505") {
      const replay = await replayIdempotentResponse(idempotencyKey, hash);
      if (replay !== null) return replay;
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function updateOrder(id: string, input: OrderUpdateInput) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (!(await lockOrder(client, id))) {
      throw new AppError(404, ErrorCode.NOT_FOUND, "Order not found.");
    }
    if (!(await customerExists(client, input.customerId))) {
      throw new AppError(404, ErrorCode.CUSTOMER_NOT_FOUND, "Customer not found.");
    }
    await replaceOrder(client, id, input.customerId, input.status);
    await deleteOrderItems(client, id);
    for (const item of input.items) await insertOrderItem(client, id, item);
    const row = await findOrderRow(client, id);
    await client.query("COMMIT");
    return row ? toOrder(row) : null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function cancelOrder(id: string) {
  return inClient(async (client) => {
    if (!(await markOrderCancelled(client, id))) return null;
    const row = await findOrderRow(client, id);
    return row ? toOrder(row) : null;
  });
}

export async function deleteOrder(id: string) {
  return inClient((client) => removeOrder(client, id));
}
