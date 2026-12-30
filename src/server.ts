import "./config/env";
import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import openapi from "../openapi.json";
import { asyncHandler } from "./common/async-handler";
import { errorHandler } from "./common/error-handler";
import { env } from "./config/env";
import { pool } from "./config/database";
import { customerRoutes } from "./modules/customers/customer.routes";
import { orderRoutes } from "./modules/orders/order.routes";
import { AppError, ErrorCode } from "./util/app-error";

const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed =
        !origin ||
        env.CORS_ORIGINS.includes("*") ||
        env.CORS_ORIGINS.includes(origin);
      callback(null, allowed);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-api-key", "Idempotency-Key"],
  }),
);
app.use(express.json({ limit: "256kb" }));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.get("/openapi.json", (_req, res) => res.json(openapi));

app.get(
  "/health",
  asyncHandler(async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      throw new AppError(
        503,
        ErrorCode.DATABASE_UNAVAILABLE,
        "Database is unavailable.",
      );
    }
  }),
);
app.use("/customers", customerRoutes);
app.use("/orders", orderRoutes);
app.use((_req, _res, next) =>
  next(new AppError(404, ErrorCode.NOT_FOUND, "Route not found.")),
);
app.use(errorHandler);

const server = app.listen(env.PORT, () =>
  console.log(`Order API listening on ${env.PORT}`),
);
const shutdown = () =>
  server.close(() => {
    void pool.end().finally(() => process.exit(0));
  });
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
