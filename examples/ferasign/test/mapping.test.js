const assert = require("node:assert/strict");
const test = require("node:test");

const { records, personForRecord } = require("../src/example-system/fixtures");
const { mapRecordToTemplateData } = require("../src/integrations/fieldMapping");
const { integrationRecord, roleMapping } = require("../src/integrations/requestMapping");

test("foreign record maps to exact example field values", () => {
  const record = records[0];
  const data = mapRecordToTemplateData(record, personForRecord(record));
  assert.deepEqual(data, {
    customer_name: "Jordan Taylor",
    customer_email: "jordan.taylor@example.com",
    engagement_number: "ACME-2026-001",
    engagement_amount: 12500,
    effective_date: "2026-08-01",
  });
});

test("foreign person maps to a FeraSign role without changing ownership", () => {
  const mapping = roleMapping({ id: "role-customer" }, personForRecord(records[0]));
  assert.deepEqual(mapping, { roleUuid: "role-customer", name: "Jordan Taylor", email: "jordan.taylor@example.com" });
});

test("local association keeps both foreign and FeraSign identifiers", () => {
  const item = integrationRecord({
    foreignRecordId: "record-2001",
    templateId: "template-1",
    request: { id: "request-1", status: "sent", signers: [] },
  });
  assert.equal(item.foreignRecordId, "record-2001");
  assert.equal(item.feraSignRequestId, "request-1");
  assert.equal(item.templateId, "template-1");
});
