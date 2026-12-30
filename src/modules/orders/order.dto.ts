import { z } from "zod";

export const idSchema = z.string().uuid();
export const orderIdParamsSchema = z.object({ id: idSchema });
export const idempotencyKeySchema = z.string().min(8).max(128);

export const itemSchema = z
  .object({
    product: z.string().trim().min(1).max(200),
    quantity: z.number().int().positive(),
    price: z.number().finite().nonnegative(),
  })
  .strict();

export const orderCreateSchema = z
  .object({
    customerId: idSchema,
    items: z.array(itemSchema).min(1).max(100),
  })
  .strict();

export const orderUpdateSchema = orderCreateSchema.extend({
  status: z.enum(["pending", "paid", "shipped", "cancelled"]),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderUpdateInput = z.infer<typeof orderUpdateSchema>;

