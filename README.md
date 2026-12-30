# Order management API

Express and TypeScript REST API backed by PostgreSQL. It supports customer creation, order CRUD, order cancellation, Zod input validation, and API-key protection for write operations.

## Requirements

- Node.js 20 or later
- PostgreSQL 14 or later

## Run locally

1. Install packages: `npm install`
2. Create a PostgreSQL database named `order_management` (or choose another name and update `DATABASE_URL`).
3. Copy `.env.example` to `.env`, set `DATABASE_URL` and a private random `API_KEY`.
4. Apply the SQL files in `migrations/` with `npm run migrate`.
5. Start in watch mode: `npm run dev`. Build with `npm run build`; run production with `npm start`.
6. Insert sample customers and orders with `npm run seed` (safe to rerun by stable seed IDs). Run migrations first.
7. Run unit tests with `npm test`.

Writes require `x-api-key: <API_KEY>`. Reads and `/health` are public. The Zod environment schema validates configuration at startup. Do not commit `.env`.

## Customer integration tests

Start the API and PostgreSQL locally, make sure `.env` contains `API_KEY`, then run `npm run test:integration`. Set `TEST_API_URL` to use a different API base URL. These tests create customers with unique test emails and leave them in the database because customer deletion is intentionally not part of this API.

## Source layout

- `src/modules/customers` and `src/modules/orders` each keep DTO schemas, routes, controllers, services, and SQL queries together.
- `src/config/env.ts` validates environment values once and exports the typed configuration.
- `src/common` contains async route handling, route-level validation, and centralized error responses.
- `src/util/app-error.ts` defines application error codes and the `AppError` class.
- Write routes use the shared `x-api-key` middleware.

## Endpoints

| Method | Path                     | Auth | Purpose                             |
| ------ | ------------------------ | ---- | ----------------------------------- |
| GET    | `/health`                | no   | Database readiness                  |
| POST   | `/customers`             | yes  | Create customer                     |
| GET    | `/orders`, `/orders/:id` | no   | Read orders and line items          |
| POST   | `/orders`                | yes  | Create pending order                |
| PUT    | `/orders/:id`            | yes  | Replace customer, status, and items |
| POST   | `/orders/:id/cancel`     | yes  | Set status to cancelled             |
| DELETE | `/orders/:id`            | yes  | Delete order                        |

Create customer example:

```http
POST /customers
Content-Type: application/json
x-api-key: local-secret

{"name":"Asha Rao","email":"asha@example.com"}
```

Order creation accepts an optional `Idempotency-Key` header (8-128 characters). Retrying the same request with the same key replays the original response without creating another order. Reusing a key with a different request returns 409. The key applies only to `POST /orders` and is stored without an expiry in this take-home implementation.

Create order example:

```http
POST /orders
Content-Type: application/json
x-api-key: local-secret

{"customerId":"550e8400-e29b-41d4-a716-446655440000","items":[{"product":"Silk scarf","quantity":2,"price":49.5}]}
```

Success responses use `{ "data": ... }`; errors use `{ "error": { "code": "...", "message": "..." } }`. Invalid input returns 400, missing resources 404, duplicate email 409, missing/invalid API key 401. Database outages return 503 on health checks.

## Design notes and trade-offs

- Customers, orders, and order items are normalized into relational tables. Order plus item writes run in one transaction.
- Prices are stored as `NUMERIC(12,2)` in PostgreSQL. The API accepts JSON numbers for simplicity; production payment flows should use integer minor units or decimal strings to avoid floating-point ambiguity.
- Order updates replace the full order representation. Cancellation is an explicit action and retains the order for audit history.
- API-key authentication is intentionally basic for a take-home exercise. Production deployments should store the key in a secret manager, rotate keys, and consider scoped identities and audit logging.
- Idempotency records are retained indefinitely; a production API should define a retention window and cleanup strategy.
- No pagination, inventory reservation, payment processing, or status transition policy is included in this small exercise.

## Deployment

Set `DATABASE_URL`, `API_KEY`, and `PORT` on a Node-capable host. `API_KEY` must be at least 16 characters. `CORS_ORIGINS` is a comma-separated origin allowlist and defaults to `*`. If the managed PostgreSQL service requires TLS, set `DATABASE_SSL=true`. Apply both SQL migrations in order before starting the service. `/health` is suitable for a basic health probe.

Swagger UI is available at `/docs`; the raw specification is served at `/openapi.json`. See `openapi.json` for the endpoint contract and `docs/shopify-webhook-design.md` for the reliability design.
