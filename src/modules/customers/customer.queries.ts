import { PoolClient } from "pg";

export async function insertCustomer(
  client: PoolClient,
  name: string,
  email: string,
) {
  const result = await client.query(
    "INSERT INTO customers(name,email) VALUES($1,$2) RETURNING id,name,email,created_at,updated_at",
    [name, email],
  );
  return result.rows[0];
}
