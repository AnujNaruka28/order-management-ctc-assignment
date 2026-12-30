import { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import { AppError, ErrorCode } from "../util/app-error";
import { env } from "../config/env";

export const requireApiKey: RequestHandler = (req, _res, next) => {
  const supplied = Buffer.from(req.header("x-api-key") ?? "");
  const expected = Buffer.from(env.API_KEY);

  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return next(
      new AppError(
        401,
        ErrorCode.UNAUTHENTICATED,
        "A valid x-api-key is required.",
      ),
    );
  }
  return next();
};
