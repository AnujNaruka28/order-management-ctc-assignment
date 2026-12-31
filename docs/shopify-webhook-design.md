# Reliable Shopify webhook processing

## Architecture

![Reliable Shopify webhook processing architecture](shopify-webhook-architecture.png)

Shopify sends webhook POST requests, such as `orders/create` or `products/update`, to the Node.js and Express API receiver. The receiver verifies Shopify's `X-Shopify-Hmac-Sha256` signature against the **raw request body** using the app secret, then validates the payload and required headers.

After validation, the receiver inserts the event into PostgreSQL's `webhook_events` inbox table. The table stores a unique Shopify event ID, event type, payload, processing status, retry count, and timestamps. The API returns HTTP 200 only after this database insert commits. This makes PostgreSQL the durable acceptance point: if the insert fails, the receiver returns a non-2xx response so Shopify can retry. The receiver does not wait for BullMQ or the order service before acknowledging the webhook.

## Publishing and processing

A publisher reads pending inbox records and publishes them as jobs to the BullMQ main queue. It marks an inbox record as queued after BullMQ confirms the publish. If publishing fails, the record remains pending and the publisher retries it. A crash between publishing and updating the inbox can publish the same event again, so queue publication and processing must tolerate duplicates. Use the Shopify event ID as the BullMQ job ID where practical, and keep the worker's database effects idempotent.

The worker pool consumes jobs and calls the order service. The worker acknowledges a job only after the order service succeeds. For transient failures, BullMQ retries with a configured attempt limit and exponential backoff. After the maximum attempts, failed jobs are moved to a separate dead-letter queue (DLQ) for inspection and controlled manual replay. The publisher's pending-event retry is separate from BullMQ's worker retry: the first handles failures publishing from PostgreSQL; the second handles failures processing a queued event.

## Duplicate delivery and idempotency

Shopify may redeliver a webhook, and the publisher may enqueue an event again if it crashes after a successful publish but before marking the inbox record queued. Therefore, the system provides **at-least-once delivery**, not a guarantee that a worker runs exactly once.

Use Shopify's event ID as the deduplication key. Enforce uniqueness for that ID in the inbox table so webhook redeliveries do not create multiple inbox records. The order service should also record the event ID with a unique constraint and apply the associated order changes in the same database transaction. If the same event reaches the worker again, the unique constraint makes the repeated effect a no-op and the worker can acknowledge the job. For a remote downstream service, pass the event ID as its idempotency key where supported.

## Reliability and monitoring

Persisting the event before acknowledging Shopify protects against a brief BullMQ or downstream outage. Pending inbox records remain available for the publisher to enqueue later. BullMQ retries processing failures with backoff, and the DLQ holds events that exceed the retry limit so they can be investigated and replayed after the cause is fixed.

Monitor webhook receipt and HMAC failures, PostgreSQL insert errors, the number and age of pending inbox records, main-queue depth and oldest-job age, publish failures, processing duration, retry counts, worker health, downstream error rates, and DLQ size. Alert on growing pending-event or queue age, worker failures, and DLQ growth. Log event IDs and processing outcomes for tracing, while redacting customer data and secrets.
