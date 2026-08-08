const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { FeraSignClient } = require("../src/ferasign/v1/client");

function server() {
  return http.createServer((req, res) => {
    const body = [];
    req.on("data", (chunk) => body.push(chunk));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      if (req.url === "/api/v1/auth") return res.end(JSON.stringify({ token: "test-token" }));
      if (req.url === "/api/v1/signature/templates") return res.end(JSON.stringify({ success: true, items: [{ id: "template-1", name: "Agreement" }] }));
      if (req.url === "/api/v1/signature/templates/template-1") return res.end(JSON.stringify({ success: true, item: { id: "template-1", name: "Agreement" } }));
      if (req.url === "/api/v1/signature/templates/template-1/preparation") return res.end(JSON.stringify({ success: true, item: { roles: [{ id: "role-1", displayName: "Customer", isRequired: true }], fields: [{ apiName: "customer_name" }] } }));
      if (req.url === "/api/v1/signature/templates/template-1/use") return res.end(JSON.stringify({ success: true, item: { uuid: "request-1", status: "draft" } }));
      if (req.url === "/api/v1/signature/envelopes/request-1/send") return res.end(JSON.stringify({ success: true, item: { uuid: "request-1", status: "sent" } }));
      if (req.url === "/api/v1/signature/envelopes/request-1") return res.end(JSON.stringify({ success: true, item: { uuid: "request-1", status: "completed" } }));
      if (req.url === "/api/v1/signature/envelopes/request-1/signing-links") return res.end(JSON.stringify({ success: true, items: [{ email: "jordan.taylor@example.com", signingUrl: "https://sign.example/link" }] }));
      if (req.url === "/api/v1/signature/envelopes/request-1/events") return res.end(JSON.stringify({ success: true, items: [{ eventType: "envelope.completed" }] }));
      if (req.url === "/api/v1/signature/envelopes/request-1/documents") return res.end(JSON.stringify({ success: true, items: [{ uuid: "document-1", fileName: "agreement.pdf" }] }));
      if (req.url === "/api/v1/signature/envelopes/request-1/documents/document-1/completed-content") {
        res.setHeader("content-type", "application/pdf"); return res.end(Buffer.from("%PDF-test"));
      }
      res.statusCode = 404; res.end(JSON.stringify({ success: false, error: { message: "not found" } }));
    });
  });
}

test("v1 client authenticates and calls template/request/document operations", async (t) => {
  const api = server(); await new Promise((resolve) => api.listen(0, resolve)); t.after(() => api.close());
  const origin = `http://127.0.0.1:${api.address().port}`;
  const client = new FeraSignClient({ apiUrl: origin, authUrl: origin, apiKey: "key", instance: "instance", onTrace: () => {} });
  assert.deepEqual(await client.listTemplates(), [{ id: "template-1", name: "Agreement" }]);
  assert.equal((await client.getTemplateWithPreparation("template-1")).preparation.roles[0].id, "role-1");
  assert.equal((await client.createRequest({ templateId: "template-1", roleMappings: [], fields: {}, foreignRecordId: "record-1" })).item.uuid, "request-1");
  assert.equal((await client.sendRequest("request-1")).item.status, "sent");
  assert.equal((await client.getRequest("request-1")).status, "completed");
  assert.equal((await client.getSigningLinks("request-1"))[0].signingUrl, "https://sign.example/link");
  assert.equal((await client.getEvents("request-1"))[0].eventType, "envelope.completed");
  assert.equal((await client.getDocuments("request-1"))[0].uuid, "document-1");
  const document = await client.getCompletedDocument("request-1", "document-1");
  assert.equal(document.contentType, "application/pdf");
  assert.equal(Buffer.from(document.data).toString(), "%PDF-test");
});
