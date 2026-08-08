# Events and webhooks

The current public surface used by this reference app provides request event polling through `GET /api/v1/signature/envelopes/:id/events`. A documented custom-application webhook registration and signature-validation contract is not present in the inspected API, so this demo does not invent `POST /api/webhooks/ferasign` behavior.

For production, use a validated FeraSign webhook when that contract is available. Until then, schedule refreshes with an idempotent cursor and retain the event IDs that have already been applied.
