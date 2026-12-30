import { ErrorRequestHandler } from "express";
import { AppError, ErrorCode } from "../util/app-error";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: "Request body must be valid JSON.",
      },
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: "Unexpected server error.",
    },
  });
};
