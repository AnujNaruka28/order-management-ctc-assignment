import { Request, Response } from "express";
import { AppError, ErrorCode } from "../../util/app-error";
import { sendNoContent, sendSuccess } from "../../util/api-response";
import { OrderCreateInput, OrderUpdateInput } from "./order.dto";
import {
  cancelOrder as cancelOrderService,
  createOrder as createOrderService,
  deleteOrder as deleteOrderService,
  getOrder as getOrderService,
  listOrders as listOrdersService,
  updateOrder as updateOrderService,
} from "./order.service";

const orderId = (req: Request) => String(req.params.id);

export const listOrders = async (_req: Request, res: Response) => {
  sendSuccess(res, await listOrdersService());
};

export const getOrder = async (req: Request, res: Response) => {
  const order = await getOrderService(orderId(req));
  if (!order) throw new AppError(404, ErrorCode.NOT_FOUND, "Order not found.");
  sendSuccess(res, order);
};

export const createOrder = async (req: Request, res: Response) => {
  const order = await createOrderService(
    req.body as OrderCreateInput,
    req.get("Idempotency-Key"),
  );
  sendSuccess(res, order, 201);
};

export const updateOrder = async (req: Request, res: Response) => {
  const order = await updateOrderService(
    orderId(req),
    req.body as OrderUpdateInput,
  );
  if (!order) throw new AppError(404, ErrorCode.NOT_FOUND, "Order not found.");
  sendSuccess(res, order);
};

export const cancelOrder = async (req: Request, res: Response) => {
  const order = await cancelOrderService(orderId(req));
  if (!order) throw new AppError(404, ErrorCode.NOT_FOUND, "Order not found.");
  sendSuccess(res, order);
};

export const deleteOrder = async (req: Request, res: Response) => {
  const deleted = await deleteOrderService(orderId(req));
  if (!deleted)
    throw new AppError(404, ErrorCode.NOT_FOUND, "Order not found.");
  sendNoContent(res);
};

