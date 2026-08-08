# Production checklist

- Store API credentials in a secret manager; never expose them to the browser or logs.
- Pin the FeraSign API version and review the v1 client before upgrading.
- Persist foreign-record ID, FeraSign request ID, template ID/version, and signer associations with unique constraints.
- Use idempotency keys for request creation when the public contract supports them; otherwise prevent duplicate submits in your own transaction.
- Set timeouts, bounded retries, and circuit-breaker behavior for FeraSign API calls.
- Respect FeraSign rate limits and make status refreshes incremental.
- Validate webhook signatures, timestamps, replay protection, and event IDs when webhooks are available.
- Keep signing links behind your own authorization; treat them as bearer credentials.
- Do not log API keys, JWTs, signing links, document contents, or unnecessary PII.
- Define document retention, legal hold, deletion, and foreign-record deletion behavior.
- Handle archived or disabled templates by storing the template version used by each request.
- Configure HTTPS, CORS, CSRF protection, secure cookies, and an allowlisted production origin.
- Authorize completed-document downloads against the local foreign record as well as the FeraSign request.
- Monitor authentication failures, template failures, unresolved roles, invalid field mappings, request creation failures, and document-download failures separately.
- Add an integration test environment with a disposable FeraSign license; the normal test suite must remain credential-free.
