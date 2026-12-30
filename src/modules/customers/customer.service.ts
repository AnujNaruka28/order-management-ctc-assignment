import { pool } from "../../config/database";
import { AppError, ErrorCode } from "../../util/app-error";
import { CustomerInput } from "./customer.dto";
import { insertCustomer } from "./customer.queries";

export async function createCustomer(input: CustomerInput) {
  const client = await pool.connect();
  try {
    return await insertCustomer(client, input.name, input.email);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError(
        409,
        ErrorCode.EMAIL_EXISTS,
        "A customer with this email already exists.",
      );
    }
    throw error;
  } finally {
    client.release();
  }
}
