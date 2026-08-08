# FeraSign examples

Public examples for integrating FeraSign into an existing application.

## Custom integration demo

[`examples/ferasign`](examples/ferasign) is a complete, runnable Example CRM integration for **FeraSign API v1**. It demonstrates template discovery, role mapping, foreign-data prefill, request creation, signer links, status polling, events, completed-document retrieval, and the local association between a foreign record and a FeraSign request.

```bash
cd examples/ferasign
cp .env.example .env
npm install
npm run dev
```

The example requires only a FeraSign license and the credentials documented in its README. It does not depend on another private application.
