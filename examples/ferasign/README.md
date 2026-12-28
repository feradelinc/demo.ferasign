# FeraSign Custom Integration Demo

This repository demonstrates how to add FeraSign electronic signatures to an existing application.

The sample includes a small fictional CRM. **Example CRM** owns customers and business records; FeraSign owns templates, signature requests, signing sessions, signer status, and completed signature documents. The local integration record stores the association between the two systems.

You need only a FeraSign license and the FeraSign API credentials made available for that license. This example does not require another Feradel product or account.

## Version and validation

This is a reference implementation for **FeraSign API v1**. The versioned client is under `src/ferasign/v1/`. It was last validated on **2026-08-08** against the v1 routes in the FeraSign API repository. Use a FeraSign server that exposes the v1 signature routes and template-preparation contract.

Treat a future API version as a deliberate migration: add `src/ferasign/v2/`, run the contract tests against it, and switch the application only after reviewing request, template, signer, status, and document changes.

## What you will learn

- authenticating a FeraSign API client for a licensed instance;
- listing templates and reading prepared roles and named fields;
- mapping people from a foreign application to FeraSign template roles;
- pre-populating fields with foreign-system values;
- creating a request from a template;
- obtaining signer-specific signing links;
- polling FeraSign for status, events, and completed documents;
- persisting a local `foreignRecordId` ↔ `feraSignRequestId` association;
- inspecting sanitized API requests and responses in developer mode.

## Architecture

```text
Example CRM (local fixtures)
  people/person-1001, records/record-2001
          |
          v
Integration layer (mapping + local association)
  fieldMapping.js, requestMapping.js, integrations.json
          |
          v
FeraSign API v1
  templates -> prepared roles/fields -> signature request
             -> signer links -> events/status -> completed document
```

The ownership boundary is intentional:

```text
Example CRM owns: record-2001, customer name/email, amount, effective date
FeraSign owns: template UUID, request UUID, signer state, signing links, documents
Demo owns: the association and the last synchronized snapshot
```

## Prerequisites

- Node.js 20 or newer;
- a FeraSign license;
- the API URL, authentication URL, API key, and licensed FeraSign product-instance identifier supplied for that license.

The current FeraSign API authenticates with an API key at `/api/v1/auth`, then uses the returned JWT plus the `instance` header for v1 routes. See [`FERASIGN_INTEGRATION_GAPS.md`](FERASIGN_INTEGRATION_GAPS.md) for the self-service credential gap.

## Setup

The v1 client also exposes dispatch review and approval for feature-enabled Sign environments. Supply a current user `sessionToken` when using `reviewDispatch`, present its manifest to the sender, and pass an explicit `{ approved: true }` only after the sender confirms that exact digest. Pass the returned credential to `sendApprovedRequest`. The API safely reconciles a repeated accepted credential. Keep the provider workflow on the first-party approval page when the sender is using an MCP tool.

`previewTemplateAnchors` reads candidate placements and warnings without writing fields. `verifyExecutedDocument` sends a locally computed SHA-256 digest and completed document version reference with no account credentials or document bytes.

```bash
cp .env.example .env
npm install
npm run dev
```

Open <http://localhost:3030>. The default fictional records and local association store are JSON fixtures; no external database is required.

Required `.env` values:

```env
FERASIGN_API_URL=https://your-sign-host
FERASIGN_AUTH_URL=https://your-auth-host
FERASIGN_API_KEY=your-licensed-api-key
FERASIGN_INSTANCE=your-licensed-ferasign-instance-uuid
PORT=3030
```

The API key is used only on the server. It is never sent to the browser or included in developer traces.

## Walkthrough

1. Open **Records** and choose an Example CRM record.
2. The app retrieves the current FeraSign templates; it does not hardcode a template list.
3. Select a template. The app retrieves its preparation metadata, including role UUIDs and exact API field names.
4. Map each required role to a local Example CRM person. The API payload uses `roleMappings: [{ roleUuid, name, email }]`.
5. Review the visible field mapping. The values are built locally by `src/integrations/fieldMapping.js`; the keys must match the prepared FeraSign field names.
6. Create the request. The app calls `POST /api/v1/signature/templates/:id/use` with the template, role mappings, scalar field data, and `record-2001` as an external reference.
7. **Signature Requests** shows the FeraSign request UUID, authoritative status, signer-specific links, events, and documents.
8. Use **Refresh Status** to poll FeraSign. When the request is complete, the completed-document link calls the FeraSign completed-content endpoint.

For a production application, replace the fixtures and JSON store with your own database and authorization rules. Keep the FeraSign request UUID as a foreign key, not as a replacement for your business record.

## Repository map

```text
src/ferasign/v1/client.js       Versioned FeraSign client and auth
src/example-system/fixtures.js Fictional people and records
src/example-system/store.js    Local integration association store
src/integrations/fieldMapping.js   Foreign data -> FeraSign fields
src/integrations/requestMapping.js Foreign people -> FeraSign roles
src/server.js                   Small HTTP API and static app server
public/                         Tutorial-style UI
docs/                           Focused integration guides
test/                           Offline contract and mapping tests
```

## Public API notes

The demo deliberately uses the public-looking v1 signature routes rather than internal database models or another Feradel product. It does not create templates, render PDFs, capture signatures, or generate audit certificates; those remain FeraSign responsibilities.

FeraSign currently exposes polling for request status and events. The basic flow therefore works as `Create → Refresh → Retrieve completed document`. A production integration should add a validated event/webhook contract when one is made available for custom applications; the demo does not invent an unsupported webhook.

## Tests

```bash
npm test
```

The tests run without FeraSign credentials. They cover foreign-data mapping, role mapping, persistence, and mocked v1 client responses for templates, request creation, status, links, events, and completed documents.

## Production checklist

See [`docs/production-checklist.md`](docs/production-checklist.md) before adapting this sample.
