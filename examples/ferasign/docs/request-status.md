# Request status

The demo refreshes four authoritative FeraSign resources in parallel:

```text
GET /api/v1/signature/envelopes/:id
GET /api/v1/signature/envelopes/:id/signing-links
GET /api/v1/signature/envelopes/:id/events
GET /api/v1/signature/envelopes/:id/documents
```

The returned status and timestamps update the local integration snapshot. The FeraSign request UUID, not the local JSON record, is the authority for the transaction state.
