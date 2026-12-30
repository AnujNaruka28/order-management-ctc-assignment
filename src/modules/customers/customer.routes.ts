import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { validate } from "../../common/validate";
import { requireApiKey } from "../../middleware/api-key";
import { createCustomer } from "./customer.controller";
import { customerInputSchema } from "./customer.dto";

export const customerRoutes = Router();

customerRoutes.post(
  "/",
  requireApiKey,
  validate(customerInputSchema),
  asyncHandler(createCustomer),
);
