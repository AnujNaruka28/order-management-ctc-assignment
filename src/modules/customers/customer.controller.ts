import { Request, Response } from "express";
import { createCustomer as createCustomerService } from "./customer.service";
import { CustomerInput } from "./customer.dto";
import { sendSuccess } from "../../util/api-response";

export const createCustomer = async (req: Request, res: Response) => {
  const customer = await createCustomerService(req.body as CustomerInput);
  sendSuccess(res, customer, 201);
};
