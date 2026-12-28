# Architecture

The application has three intentionally visible layers:

1. `src/example-system/` is the foreign application. It owns people and generic business records.
2. `src/integrations/` translates foreign values into FeraSign role and field payloads and stores the local association.
3. `src/ferasign/v1/` is the only place that makes FeraSign API calls.

`src/server.js` composes those layers into a small server API for the browser. The browser never receives the FeraSign API key or JWT.

The local JSON association has both IDs:

```json
{
  "foreignRecordId": "record-2001",
  "feraSignRequestId": "<FeraSign request UUID>",
  "templateId": "<FeraSign template UUID>",
  "status": "sent"
}
```

FeraSign remains authoritative for request status, signer state, events, links, and completed documents.
