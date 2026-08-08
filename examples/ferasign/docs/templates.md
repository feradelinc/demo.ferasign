# Templates, roles, and fields

The app first calls `GET /api/v1/signature/templates`. It then calls the selected template's preparation endpoint:

```text
GET /api/v1/signature/templates/:templateId/preparation
```

Preparation metadata is authoritative for role UUIDs and exact named field keys. The demo never guesses a template ID or silently invents a role. If a template is not prepared, FeraSign returns the useful error and the UI labels it as a FeraSign API error.

Template creation and field design are intentionally outside this sample. Create and prepare templates in FeraSign, then consume them here.
