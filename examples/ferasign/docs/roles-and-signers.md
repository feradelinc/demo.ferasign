# Roles and signers

Template roles belong to FeraSign. People belong to Example CRM. The UI maps a prepared role UUID to a local person and sends:

```json
{ "roleUuid": "<FeraSign role UUID>", "name": "Jordan Taylor", "email": "jordan.taylor@example.com" }
```

FeraSign validates required roles and signer email addresses. The sample does not copy the foreign person into a second identity system; it supplies the identity needed for this request and keeps the local person ID in its own database.
