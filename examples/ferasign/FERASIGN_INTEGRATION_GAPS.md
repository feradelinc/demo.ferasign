# FeraSign integration gaps

This file records platform limitations discovered while turning an existing first-party FeraSign consumer into a standalone public example. The demo does not conceal these with private service calls.

## Gap: Self-service custom-application credentials

Current first-party consumer behavior:

The first-party consumer receives a JWT from the authentication service and sends it to the FeraSign API with an `instance` header. Its service-side provisioning and license checks are internal platform behavior.

Public API availability:

The v1 API accepts `POST /api/v1/auth` with `x-api-key` and `instance`, then accepts the returned JWT on `/api/v1/signature/*`. The API does not currently expose a documented, self-service custom-application registration/credential issuance flow in this repository.

Problem:

A developer with only a FeraSign license needs an administrator-provided API key and licensed instance identifier. They cannot create, rotate, scope, or revoke a custom application credential through a public FeraSign API.

Recommended FeraSign API change:

Add a documented custom-application credential resource scoped to a licensee and FeraSign instance. Support creation, rotation, revocation, least-privilege scopes, expiry, and an exchange endpoint that returns a short-lived v1 access token. Keep the existing API-key → JWT flow as a compatibility path.

Required for public demo:

No for a controlled reference demo; Yes for frictionless self-service adoption.

## Gap: Public event/webhook contract

Current first-party consumer behavior:

Internal hooks and product integrations can receive lifecycle events, while the client refreshes signing links and envelope events directly.

Public API availability:

The signature API exposes `GET /api/v1/signature/envelopes/:id/events`, but no documented custom-application webhook registration and signature-validation contract is present here.

Problem:

Polling is sufficient for this demo but is less efficient and less timely for production applications.

Recommended FeraSign API change:

Provide per-license webhook endpoints with event subscriptions, signed delivery envelopes, replay protection, retry policy, and a delivery-history endpoint.

Required for public demo:

No. The demo intentionally uses polling and documents webhooks as a production enhancement.

## Gap: Completed-document URL contract

Current first-party consumer behavior:

It calls authenticated completed-content routes and streams the document through the application.

Public API availability:

The authenticated route `GET /api/v1/signature/envelopes/:id/documents/:documentId/completed-content` exists, but the repository does not define a short-lived, application-safe download URL contract.

Problem:

An integration must proxy the document or expose its own authorization boundary instead of safely handing a user a temporary FeraSign URL.

Recommended FeraSign API change:

Return short-lived, audience-bound download URLs with explicit document and request scope, or document a signed-download exchange intended for custom applications.

Required for public demo:

No. The demo proxies the authenticated content response through its server.
