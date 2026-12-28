# Completed documents

After FeraSign reports `completed`, the demo proxies:

```text
GET /api/v1/signature/envelopes/:id/documents/:documentId/completed-content
```

The browser receives the content through the demo server, which keeps the API token private. Production applications should add their own authorization, retention, audit, and access logging before exposing a download action.
