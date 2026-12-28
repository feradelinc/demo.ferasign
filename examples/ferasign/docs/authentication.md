# Authentication

The v1 client performs a server-side two-step exchange:

1. `POST {FERASIGN_AUTH_URL}/api/v1/auth` with `x-api-key` and the licensed `instance` identifier.
2. Send the returned JWT as `x-auth-token` plus the same `instance` header to FeraSign `/api/v1/signature/*` routes.

The key and token never reach the browser. The client retries one expired/unauthorized request after authenticating again. Authentication errors are labeled as **FeraSign authentication** errors in the demo UI.

This is the currently implemented v1 contract, not a promise that an API key is the long-term public credential model. The missing self-service application-credential flow is recorded in `FERASIGN_INTEGRATION_GAPS.md`.
