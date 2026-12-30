import { pool } from "../src/config/database";

type SeedCustomer = {
  id: string;
  name: string;
  email: string;
};

type SeedOrder = {
  id: string;
  customerEmail: string;
  status: "pending" | "paid" | "shipped";
  items: Array<{
    id: string;
    product: string;
    quantity: number;
    price: number;
  }>;
};

const customers: SeedCustomer[] = [
  {
    id: "a1111111-1111-4111-8111-111111111111",
    name: "Asha Rao",
    email: "asha.seed@example.test",
  },
  {
    id: "a2222222-2222-4222-8222-222222222222",
    name: "Kabir Mehta",
    email: "kabir.seed@example.test",
  },
  {
    id: "a3333333-3333-4333-8333-333333333333",
    name: "Mira Shah",
    email: "mira.seed@example.test",
  },
];

const orders: SeedOrder[] = [
  {
    id: "b1111111-1111-4111-8111-111111111111",
    customerEmail: "asha.seed@example.test",
    status: "paid",
    items: [
      {
        id: "c1111111-1111-4111-8111-111111111111",
        product: "Handwoven silk scarf",
        quantity: 1,
        price: 2490,
      },
      {
        id: "c2222222-2222-4222-8222-222222222222",
        product: "Cotton tote",
        quantity: 2,
        price: 890,
      },
    ],
  },
  {
    id: "b2222222-2222-4222-8222-222222222222",
    customerEmail: "kabir.seed@example.test",
    status: "shipped",
    items: [
      {
        id: "c3333333-3333-4333-8333-333333333333",
        product: "Linen overshirt",
        quantity: 1,
        price: 4290,
      },
    ],
  },
  {
    id: "b3333333-3333-4333-8333-333333333333",
    customerEmail: "mira.seed@example.test",
    status: "pending",
    items: [
      {
        id: "c4444444-4444-4444-8444-444444444444",
        product: "Hand-block printed kurta",
        quantity: 1,
        price: 3590,
      },
    ],
  },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const customerIds = new Map<string, string>();
    for (const customer of customers) {
      const result = await client.query(
        `INSERT INTO customers(id, name, email)
         VALUES($1, $2, $3)
         ON CONFLICT(email) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [customer.id, customer.name, customer.email],
      );
      customerIds.set(customer.email, String(result.rows[0].id));
    }

    for (const order of orders) {
      const customerId = customerIds.get(order.customerEmail);
      if (!customerId)
        throw new Error(`Seed customer missing: ${order.customerEmail}`);

      await client.query(
        `INSERT INTO orders(id, customer_id, status)
         VALUES($1, $2, $3)
         ON CONFLICT(id) DO NOTHING`,
        [order.id, customerId, order.status],
      );

      for (const item of order.items) {
        await client.query(
          `INSERT INTO order_items(id, order_id, product, quantity, price)
           VALUES($1, $2, $3, $4, $5)
           ON CONFLICT(id) DO NOTHING`,
          [item.id, order.id, item.product, item.quantity, item.price],
        );
      }
    }

    await client.query("COMMIT");
    console.log(
      `Seeded ${customers.length} customers and ${orders.length} orders.`,
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error: unknown) => {
  console.error("Database seed failed:", error);
  process.exitCode = 1;
});
