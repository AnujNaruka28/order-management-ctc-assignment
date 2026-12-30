import {
  NextFunction,
  Request,
  RequestHandler,
  Response,
  Router,
} from "express";
import { asyncHandler } from "../../common/async-handler";
import { validate } from "../../common/validate";
import { requireApiKey } from "../../middleware/api-key";
import { AppError, ErrorCode } from "../../util/app-error";
import {
  cancelOrder,
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  updateOrder,
} from "./order.controller";
import {
  idempotencyKeySchema,
  orderCreateSchema,
  orderIdParamsSchema,
  orderUpdateSchema,
} from "./order.dto";

export const orderRoutes = Router();
const idValidation = validate(orderIdParamsSchema, "params");
const validateIdempotencyKey: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const key = req.get("Idempotency-Key");
  if (key === undefined) return next();
  const parsed = idempotencyKeySchema.safeParse(key);
  if (!parsed.success) {
    return next(
      new AppError(
        400,
        ErrorCode.VALIDATION_ERROR,
        "Idempotency-Key must be 8-128 characters.",
      ),
    );
  }
  return next();
};

orderRoutes.get("/", asyncHandler(listOrders));
orderRoutes.get("/:id", idValidation, asyncHandler(getOrder));
orderRoutes.post(
  "/",
  requireApiKey,
  validate(orderCreateSchema),
  validateIdempotencyKey,
  asyncHandler(createOrder),
);
orderRoutes.put(
  "/:id",
  requireApiKey,
  idValidation,
  validate(orderUpdateSchema),
  asyncHandler(updateOrder),
);
orderRoutes.post(
  "/:id/cancel",
  requireApiKey,
  idValidation,
  asyncHandler(cancelOrder),
);
orderRoutes.delete(
  "/:id",
  requireApiKey,
  idValidation,
  asyncHandler(deleteOrder),
);
