require("dotenv").config();
const express = require("express");
const path = require("node:path");

const { FeraSignClient, FeraSignError, redact } = require("./ferasign/v1/client");
const { people, records, recordView } = require("./example-system/fixtures");
const store = require("./example-system/store");
const { mapRecordToTemplateData } = require("./integrations/fieldMapping");
const { integrationRecord } = require("./integrations/requestMapping");

const app = express();
const traces = [];

function trace(entry) {
  traces.unshift(redact(entry));
  traces.splice(12);
}

function client() {
  return new FeraSignClient({
    apiUrl: process.env.FERASIGN_API_URL,
    authUrl: process.env.FERASIGN_AUTH_URL,
    apiKey: process.env.FERASIGN_API_KEY,
    instance: process.env.FERASIGN_INSTANCE,
    onTrace: trace,
  });
}

function localRecord(id) {
  return records.find((record) => record.id === id) || null;
}

function apiError(error) {
  if (error instanceof FeraSignError) {
    return { status: error.status, body: { success: false, source: error.service, error: { code: error.code, message: error.message, details: error.details } } };
  }
  return { status: 500, body: { success: false, source: "Example CRM", error: { code: "example_crm_error", message: error.message || "The example application could not complete the operation." } } };
}

async function refreshIntegration(integration) {
  const fera = client();
  const [request, signingLinks, events, documents] = await Promise.all([
    fera.getRequest(integration.feraSignRequestId),
    fera.getSigningLinks(integration.feraSignRequestId),
    fera.getEvents(integration.feraSignRequestId),
    fera.getDocuments(integration.feraSignRequestId),
  ]);
  const updated = {
    ...integration,
    updatedAt: new Date().toISOString(),
    status: request?.status || integration.status,
    completedAt: request?.completedAt || null,
    signers: request?.recipients || request?.signers || integration.signers,
    signingLinks,
    events,
    documents,
    request,
  };
  return store.upsert(updated);
}

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/health", (_req, res) => res.json({ success: true, application: "FeraSign Custom Integration Demo", apiVersion: "v1" }));
app.get("/api/records", (_req, res) => res.json({ success: true, items: records.map(recordView) }));
app.get("/api/people", (_req, res) => res.json({ success: true, items: people }));
app.get("/api/integrations", (_req, res) => res.json({ success: true, items: store.list().map((item) => ({ ...item, record: recordView(localRecord(item.foreignRecordId)) })) }));
app.get("/api/developer", (_req, res) => res.json({ success: true, apiVersion: "v1", configuredHost: process.env.FERASIGN_API_URL || "", traces }));

app.get("/api/templates", async (_req, res) => {
  try {
    const items = await client().listTemplates();
    res.json({ success: true, items });
  } catch (error) {
    const result = apiError(error); res.status(result.status).json(result.body);
  }
});

app.get("/api/templates/:id", async (req, res) => {
  try {
    const item = await client().getTemplateWithPreparation(req.params.id);
    res.json({ success: true, item });
  } catch (error) {
    const result = apiError(error); res.status(result.status).json(result.body);
  }
});

app.post("/api/requests", async (req, res) => {
  try {
    const { recordId, templateId, roleMappings = [], fields = {} } = req.body || {};
    const record = localRecord(recordId);
    const person = record ? people.find((candidate) => candidate.id === record.customerId) : null;
    if (!record || !person) throw new Error("Example CRM record or customer was not found.");
    if (!templateId) throw new Error("A FeraSign template is required.");
    if (!Array.isArray(roleMappings) || roleMappings.length === 0) throw new Error("Map at least one FeraSign role to a person.");
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new Error("Template fields must be an object.");
    const mappedFields = Object.keys(fields).length ? fields : mapRecordToTemplateData(record, person);
    const fera = client();
    const result = await fera.createRequest({ templateId, roleMappings, fields: mappedFields, foreignRecordId: record.id, title: record.title });
    const created = result?.item || result;
    const sendResult = await fera.sendRequest(created.uuid);
    const request = sendResult?.item || sendResult || created;
    if (!request?.uuid) throw new Error("FeraSign did not return a signature request ID.");
    let signingLinks = [];
    try { signingLinks = await fera.getSigningLinks(request.uuid); } catch (_error) { /* links can become available just after send */ }
    const saved = store.upsert(integrationRecord({ foreignRecordId: record.id, templateId, request: { id: request.uuid, status: request.status || "sent", signers: request.recipients || [], signingLinks } }));
    res.status(201).json({ success: true, item: { ...saved, record: recordView(record), templateData: mappedFields, feraSign: { created: result, sent: sendResult } } });
  } catch (error) {
    const result = apiError(error); res.status(result.status).json(result.body);
  }
});

async function sendRequestDetail(req, res) {
  try {
    const integration = store.findById(req.params.id) || store.list().find((item) => item.feraSignRequestId === req.params.id);
    if (!integration) return res.status(404).json({ success: false, source: "Example CRM", error: { message: "Local integration record not found." } });
    const item = await refreshIntegration(integration);
    res.json({ success: true, item: { ...item, record: recordView(localRecord(item.foreignRecordId)) } });
  } catch (error) {
    const result = apiError(error); res.status(result.status).json(result.body);
  }
}

app.get("/api/requests/:id", sendRequestDetail);

app.post("/api/requests/:id/refresh", sendRequestDetail);

app.get("/api/requests/:id/documents/:documentId", async (req, res) => {
  try {
    const integration = store.findById(req.params.id) || store.list().find((item) => item.feraSignRequestId === req.params.id);
    if (!integration) return res.status(404).json({ success: false, source: "Example CRM", error: { message: "Local integration record not found." } });
    const document = await client().getCompletedDocument(integration.feraSignRequestId, req.params.documentId);
    res.type(document.contentType).send(document.data);
  } catch (error) {
    const result = apiError(error); res.status(result.status).json(result.body);
  }
});

app.use((error, _req, res, _next) => {
  const result = apiError(error); res.status(result.status).json(result.body);
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3030);
  app.listen(port, () => console.log(`FeraSign Custom Integration Demo listening on http://localhost:${port}`));
}

module.exports = { app, client, refreshIntegration };
