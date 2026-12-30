import { z } from "zod";

export const customerInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
  })
  .strict();

export type CustomerInput = z.infer<typeof customerInputSchema>;
