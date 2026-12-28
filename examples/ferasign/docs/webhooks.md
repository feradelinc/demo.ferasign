# Events and webhooks

The reference app polls request events through `GET /api/v1/signature/envelopes/:id/events`. Use an idempotent cursor and retain the event IDs already applied.

An explicitly provisioned v5 FeraHooks destination can also receive `ferasign.envelope.sent`. The [verification example](../src/ferasign/v1/signed-hook.js) verifies the exact request bytes, HMAC time window, and expected product instance before returning the event UUID and envelope UUID. Supply the raw body before JSON parsing and load the destination signing secret from your runtime configuration.

Store the logical event UUID in a durable inbox in the same transaction as your local effect. Return a success status for an identical replay. The FeraHooks delivery UUID may change on replay. Use the authorized envelope endpoint to resolve current status if events arrive out of order. The reference demo does not register or expose a callback route.
