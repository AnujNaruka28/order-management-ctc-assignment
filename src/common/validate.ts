import { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodType } from "zod";
import { AppError, ErrorCode } from "../util/app-error";

type RequestPart = "body" | "params" | "query";

export const validate =
  <T>(schema: ZodType<T>, part: RequestPart = "body"): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req[part]);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || part}: ${issue.message}`)
        .join("; ");
      return next(new AppError(400, ErrorCode.VALIDATION_ERROR, message));
    }

    (req as Request & Record<RequestPart, unknown>)[part] = parsed.data;
    return next();
  };
