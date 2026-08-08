# Creating a request

The integration sends the selected template ID, role mappings, scalar field values, and the foreign record reference:

```json
{
  "sourceApplication": "ferasign-custom-integration-demo",
  "sourceSystem": "example-crm",
  "metadata": { "externalReference": "record-2001" },
  "roleMappings": [{ "roleUuid": "...", "name": "Jordan Taylor", "email": "jordan.taylor@example.com" }],
  "data": {
    "customer_name": "Jordan Taylor",
    "engagement_number": "ACME-2026-001"
  }
}
```

This is submitted to `POST /api/v1/signature/templates/:templateId/use`. FeraSign validates required roles and exact field names. The integration stores the returned envelope UUID locally.
