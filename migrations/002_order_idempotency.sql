CREATE TABLE IF NOT EXISTS order_idempotency_keys (
  key VARCHAR(128) PRIMARY KEY,
  request_hash CHAR(64) NOT NULL,
  response JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
