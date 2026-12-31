# Shopify webhook processing design

Shopify's application backend sends webhook POST requests to the Node.js receiver. The receiver verifies `X-Shopify-Hmac-Sha256` against the raw request body using the app secret, validates the event, and publishes it to the durable main queue. It returns HTTP 200 only after the queue confirms the event was accepted. If publishing fails, it returns a non-2xx response so Shopify can retry delivery.

![Shopify webhook event flow](shopify-webhook-flow.png)

A worker pool consumes messages from the main queue and calls the order service. The worker ACKs a message only after the order service succeeds. Transient failures are retried on the main queue with bounded exponential backoff. After the retry limit, the broker moves the message to a separate dead-letter queue (DLQ); operators can inspect, fix, and replay it.

Shopify's event ID is the deduplication key. The order service should record that ID with a unique constraint and apply the event's database changes in the same transaction. A redelivery then becomes a no-op and can be ACKed. If the downstream service is remote, pass the event ID as its idempotency key where supported. HMAC verifies who sent a request; the event ID prevents duplicate effects.

Monitor webhook receipt and signature failures, main-queue depth and oldest-message age, processing duration, retry counts, DLQ count, database health, and downstream error rates. Alert when queue age or DLQ count exceeds an agreed threshold. Redact sensitive customer data from logs.
