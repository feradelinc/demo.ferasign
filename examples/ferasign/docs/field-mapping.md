# Field mapping

`src/integrations/fieldMapping.js` is deliberately small and explicit. It translates an Example CRM record and person into the keys expected by a prepared FeraSign template.

Foreign application values:

| FeraSign field | Example CRM value | Owner |
| --- | --- | --- |
| `customer_name` | Jordan Taylor | Example CRM |
| `customer_email` | jordan.taylor@example.com | Example CRM |
| `engagement_number` | ACME-2026-001 | Example CRM |
| `engagement_amount` | 12500 | Example CRM |
| `effective_date` | 2026-08-01 | Example CRM |

The UI uses the actual field names returned by FeraSign preparation metadata. A field value is scalar and is sent as `data`; signatures and other system-controlled fields are not prefilled by this sample.
