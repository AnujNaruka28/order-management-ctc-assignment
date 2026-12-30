import { PoolClient } from "pg";

const orderSelect = `
  SELECT o.id, o.customer_id, o.status, o.created_at, o.updated_at,
    c.name AS customer_name, c.email AS customer_email,
    COALESCE(
      json_agg(
        json_build_object(
          'id', i.id,
          'product', i.product,
          'quantity', i.quantity,
          'price', i.price
        ) ORDER BY i.id
      ) FILTER (WHERE i.id IS NOT NULL),
      '[]'
    ) AS items
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  LEFT JOIN order_items i ON i.order_id = o.id`;

export async function listOrderRows(client: PoolClient) {
  const result = await client.query(
    `${orderSelect} GROUP BY o.id, c.id ORDER BY o.created_at DESC`,
  );
  return result.rows;
}

export async function findOrderRow(client: PoolClient, id: string) {
  const result = await client.query(
    `${orderSelect} WHERE o.id = $1 GROUP BY o.id, c.id`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function customerExists(client: PoolClient, customerId: string) {
  const result = await client.query("SELECT id FROM customers WHERE id = $1", [
    customerId,
  ]);
  return (result.rowCount ?? 0) > 0;
}

export async function insertOrder(client: PoolClient, customerId: string) {
  const result = await client.query(
    "INSERT INTO orders(customer_id, status) VALUES($1, 'pending') RETURNING id",
    [customerId],
  );
  return String(result.rows[0].id);
}

export async function insertOrderItem(
  client: PoolClient,
  orderId: string,
  item: { product: string; quantity: number; price: number },
) {
  await client.query(
    "INSERT INTO order_items(order_id, product, quantity, price) VALUES($1, $2, $3, $4)",
    [orderId, item.product, item.quantity, item.price],
  );
}

export async function lockOrder(client: PoolClient, id: string) {
  const result = await client.query(
    "SELECT id FROM orders WHERE id = $1 FOR UPDATE",
    [id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function replaceOrder(
  client: PoolClient,
  id: string,
  customerId: string,
  status: string,
) {
  await client.query(
    "UPDATE orders SET customer_id = $1, status = $2, updated_at = now() WHERE id = $3",
    [customerId, status, id],
  );
}

export async function deleteOrderItems(client: PoolClient, id: string) {
  await client.query("DELETE FROM order_items WHERE order_id = $1", [id]);
}

export async function markOrderCancelled(client: PoolClient, id: string) {
  const result = await client.query(
    "UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1 RETURNING id",
    [id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function removeOrder(client: PoolClient, id: string) {
  const result = await client.query("DELETE FROM orders WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function findIdempotencyRecord(client: PoolClient, key: string) {
  const result = await client.query(
    "SELECT request_hash, response FROM order_idempotency_keys WHERE key = $1",
    [key],
  );
  return result.rows[0] ?? null;
}

export async function insertIdempotencyRecord(
  client: PoolClient,
  key: string,
  requestHash: string,
  response: unknown,
) {
  await client.query(
    "INSERT INTO order_idempotency_keys(key, request_hash, response) VALUES($1, $2, $3)",
    [key, requestHash, response],
  );
}
