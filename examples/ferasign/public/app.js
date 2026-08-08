const state = { records: [], people: [], templates: [], selectedRecord: null, selectedTemplate: null, integrations: [] };
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const money = (value) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value || 0));
const date = (value) => value ? new Date(value).toLocaleDateString() : "—";
const json = (value) => JSON.stringify(value, null, 2);

async function api(path, options = {}) {
  const response = await fetch(path, { headers: { "content-type": "application/json" }, ...options });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new Error(body.error?.message || body.error || "The request failed.");
  return body;
}

function showTab(name) {
  document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.toggle("active", panel.id === `tab-${name}`));
  if (name === "requests") loadRequests();
  if (name === "templates") loadTemplates();
  if (name === "developer") loadDeveloper();
}

function renderRecords() {
  $("records").innerHTML = state.records.map((record) => `
    <article class="record-card">
      <p class="eyebrow">${esc(record.number)}</p><h3>${esc(record.title)}</h3>
      <div class="amount">${money(record.amount)}</div>
      <div class="meta"><span>Customer: ${esc(record.customer?.firstName)} ${esc(record.customer?.lastName)}</span><span>Effective: ${esc(record.effectiveDate)}</span><span>Account manager: ${esc(record.accountManager)}</span></div>
      <button class="button primary choose-record" data-id="${esc(record.id)}" style="margin-top:15px">Create Signature Request</button>
    </article>`).join("");
  document.querySelectorAll(".choose-record").forEach((button) => button.addEventListener("click", () => openBuilder(button.dataset.id)));
}

async function loadRecords() {
  const [recordResult, peopleResult] = await Promise.all([api("/api/records"), api("/api/people")]);
  state.records = recordResult.items; state.people = peopleResult.items; renderRecords();
}

async function loadTemplates() {
  const target = $("templates");
  target.innerHTML = "<p class='muted'>Loading templates from FeraSign…</p>";
  try {
    state.templates = (await api("/api/templates")).items;
    target.innerHTML = state.templates.length ? state.templates.map((template) => `
      <article class="template-card"><p class="eyebrow">${esc(template.publicationStatus || "template")}</p><h3>${esc(template.name || template.id)}</h3>
      <div class="meta"><span>${esc(template.description || "No description")}</span><span>Template ID: <code>${esc(template.id)}</code></span><span>Preparation: ${esc(template.preparationStatus || "unknown")}</span><span>${template.variables?.length || 0} named field(s)</span></div></article>`).join("") : "<p class='muted'>No templates are available to this FeraSign account.</p>";
  } catch (error) { target.innerHTML = `<div class="alert error">${esc(error.message)}</div>`; }
}

function personOptions(selectedId) {
  return state.people.map((person) => `<option value="${esc(person.id)}" ${person.id === selectedId ? "selected" : ""}>${esc(person.firstName)} ${esc(person.lastName)} · ${esc(person.email)}</option>`).join("");
}

function roleId(role) { return role?.id || role?.uuid || role?.roleUuid || ""; }
function roleName(role) { return role?.displayName || role?.name || role?.roleKey || roleId(role); }
function fieldName(field) { return field?.apiName || field?.name || field?.metadata?.apiName || field?.metadata?.name || field?.label || ""; }
function externalValue(name, record, person) {
  const key = String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "_");
  const values = {
    customer_name: `${person.firstName} ${person.lastName}`, customer_email: person.email,
    engagement_number: record.number, agreement_number: record.number, account_number: record.number,
    engagement_amount: record.amount, agreement_amount: record.amount, amount: record.amount,
    effective_date: record.effectiveDate, start_date: record.effectiveDate,
  };
  return values[key] ?? "";
}

function renderFieldMapping() {
  const record = state.selectedRecord; const person = record?.customer;
  const fields = state.selectedTemplate?.preparation?.fields || state.selectedTemplate?.variables || [];
  const usable = fields.map((field) => ({ name: fieldName(field), value: externalValue(fieldName(field), record, person) })).filter((field) => field.name);
  const mapped = usable.length ? usable : ["customer_name", "customer_email", "engagement_number", "engagement_amount", "effective_date"].map((name) => ({ name, value: externalValue(name, record, person) }));
  $("field-mapping").innerHTML = `<table class="mapping-table"><thead><tr><th>FeraSign API field</th><th>Value from Example CRM</th><th>Owner</th></tr></thead><tbody>${mapped.map((field) => `<tr><td><code>${esc(field.name)}</code></td><td><input class="field-value" data-field="${esc(field.name)}" value="${esc(field.value)}"></td><td><span class="badge">Example CRM</span></td></tr>`).join("")}</tbody></table>`;
  updatePreview();
}

function roleMappings() {
  return [...document.querySelectorAll(".role-row")].map((row) => {
    const role = JSON.parse(row.dataset.role); const person = state.people.find((item) => item.id === row.querySelector("select").value);
    return { roleUuid: roleId(role), name: `${person.firstName} ${person.lastName}`, email: person.email };
  });
}

function fields() { return Object.fromEntries([...document.querySelectorAll(".field-value")].map((input) => [input.dataset.field, input.value])); }
function updatePreview() {
  if (!state.selectedTemplate || !state.selectedRecord) return;
  $("request-preview").textContent = json({ templateId: state.selectedTemplate.id, roleMappings: roleMappings(), fields: fields(), externalReference: state.selectedRecord.id });
}

async function openBuilder(recordId) {
  state.selectedRecord = state.records.find((record) => record.id === recordId);
  $("request-builder").classList.remove("hidden"); $("builder-error").classList.add("hidden");
  const record = state.selectedRecord;
  $("selected-record").innerHTML = `<strong>${esc(record.title)}</strong> <code>${esc(record.id)}</code><br><span class="muted">${esc(record.customer.firstName)} ${esc(record.customer.lastName)} · ${esc(record.number)} · ${money(record.amount)}</span>`;
  await loadTemplateOptions();
  window.scrollTo({ top: $("request-builder").offsetTop - 20, behavior: "smooth" });
}

async function loadTemplateOptions() {
  if (!state.templates.length) state.templates = (await api("/api/templates")).items;
  $("template-select").innerHTML = `<option value="">Choose a template…</option>${state.templates.map((template) => `<option value="${esc(template.id)}">${esc(template.name || template.id)}</option>`).join("")}`;
  $("role-mappings").innerHTML = "<span class='muted'>Choose a template to load its roles.</span>";
  $("field-mapping").innerHTML = "<span class='muted'>Choose a template to inspect its fields.</span>";
}

async function selectTemplate(templateId) {
  if (!templateId) { state.selectedTemplate = null; return; }
  $("role-mappings").innerHTML = "<span class='muted'>Loading template roles…</span>";
  state.selectedTemplate = await api(`/api/templates/${encodeURIComponent(templateId)}`).then((result) => result.item);
  const roles = state.selectedTemplate.preparation?.roles || [];
  $("role-mappings").innerHTML = roles.length ? roles.map((role) => `<div class="role-row" data-role='${esc(JSON.stringify(role))}'><div><strong>${esc(roleName(role))}</strong><br><span class="muted">${role.isRequired ? "Required signer" : "Optional signer"}</span></div><select>${personOptions(state.selectedRecord.customer.id)}</select></div>`).join("") : "<span class='muted'>This template has no prepared roles.</span>";
  renderFieldMapping(); document.querySelectorAll(".role-row select,.field-value").forEach((input) => input.addEventListener("input", updatePreview)); updatePreview();
}

async function createRequest() {
  const error = $("builder-error"); error.classList.add("hidden");
  try {
    if (!state.selectedRecord || !state.selectedTemplate) throw new Error("Choose a record and FeraSign template first.");
    const result = await api("/api/requests", { method: "POST", body: JSON.stringify({ recordId: state.selectedRecord.id, templateId: state.selectedTemplate.id, roleMappings: roleMappings(), fields: fields() }) });
    await loadRequests(); showTab("requests"); renderRequestDetail(result.item); renderDeveloper();
  } catch (failure) { error.textContent = failure.message; error.classList.remove("hidden"); }
}

function statusClass(status) { return String(status || "").toLowerCase().replace(/[^a-z_]/g, ""); }
function renderRequests() {
  const target = $("requests");
  target.innerHTML = state.integrations.length ? state.integrations.map((item) => `<article class="request-card" data-id="${esc(item.id)}"><p class="eyebrow">${esc(item.record?.number || item.foreignRecordId)}</p><h3>${esc(item.record?.title || item.feraSignRequestId)}</h3><span class="status ${statusClass(item.status)}">${esc(item.status || "unknown")}</span><div class="meta" style="margin-top:8px"><span>Local record: ${esc(item.foreignRecordId)}</span><span>FeraSign request: ${esc(item.feraSignRequestId)}</span></div></article>`).join("") : "<p class='muted'>No local associations yet. Create a request from Records.</p>";
  document.querySelectorAll(".request-card").forEach((card) => card.addEventListener("click", () => loadRequestDetail(card.dataset.id)));
}
async function loadRequests() { try { state.integrations = (await api("/api/integrations")).items; renderRequests(); } catch (error) { $("requests").innerHTML = `<div class="alert error">${esc(error.message)}</div>`; } }
async function loadRequestDetail(id) { try { const result = await api(`/api/requests/${encodeURIComponent(id)}`); renderRequestDetail(result.item); renderDeveloper(); } catch (error) { $("request-detail").innerHTML = `<div class="alert error">${esc(error.message)}</div>`; $("request-detail").classList.remove("hidden"); } }
function renderRequestDetail(item) {
  const links = Array.isArray(item.signingLinks) ? item.signingLinks : [];
  const docs = Array.isArray(item.documents) ? item.documents : [];
  $("request-detail").classList.remove("hidden");
  $("request-detail").innerHTML = `<div class="section-heading"><div><p class="eyebrow">Local association · ${esc(item.foreignRecordId)}</p><h2>${esc(item.record?.title || "Signature request")}</h2></div><button class="button ghost" id="refresh-detail">Refresh Status</button></div>
    <div class="detail-grid"><div class="detail-item"><small>FeraSign request ID</small><code>${esc(item.feraSignRequestId)}</code></div><div class="detail-item"><small>Status</small><span class="status ${statusClass(item.status)}">${esc(item.status || "unknown")}</span></div><div class="detail-item"><small>Created</small>${esc(date(item.createdAt))}</div><div class="detail-item"><small>Completed</small>${esc(date(item.completedAt))}</div></div>
    <h3>Signing links</h3><div class="links">${links.length ? links.map((link) => { const url = link.signingUrl || link.url || link.link; return `<div class="link-row"><strong>${esc(link.name || link.email || link.role || "Signer")}</strong>${url ? `<a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(url)}</a><button class="button ghost copy-link" data-link="${esc(url)}">Copy</button>` : `<span class="muted">No link available (${esc(link.status || "pending")})</span>`}</div>`; }).join("") : "<span class='muted'>FeraSign has not returned a signing link yet.</span>"}</div>
    <h3>Completed documents</h3><div class="links">${docs.length ? docs.map((doc) => `<div class="link-row"><strong>${esc(doc.displayName || doc.fileName || doc.uuid || doc.id)}</strong>${item.status === "completed" ? `<a href="/api/requests/${esc(item.id)}/documents/${esc(doc.uuid || doc.id)}" target="_blank">Download completed document</a>` : `<span class="muted">Available after completion</span>`}</div>`).join("") : "<span class='muted'>No documents returned.</span>"}</div>
    <details class="api-details"><summary>View FeraSign response</summary><pre>${esc(json({ request: item.request, events: item.events }))}</pre></details>`;
  $("refresh-detail").addEventListener("click", () => loadRequestDetail(item.id));
  document.querySelectorAll(".copy-link").forEach((button) => button.addEventListener("click", async () => { await navigator.clipboard.writeText(button.dataset.link); button.textContent = "Copied"; }));
}

async function loadDeveloper() { try { const result = await api("/api/developer"); $("traces").textContent = result.traces?.length ? json(result.traces) : "No API calls yet."; } catch (error) { $("traces").textContent = error.message; } }
function renderDeveloper() { loadDeveloper(); }

document.querySelectorAll(".tab").forEach((button) => button.addEventListener("click", () => showTab(button.dataset.tab)));
$("template-select").addEventListener("change", (event) => selectTemplate(event.target.value).catch((error) => { $("role-mappings").innerHTML = `<div class='alert error'>${esc(error.message)}</div>`; }));
$("create-request").addEventListener("click", createRequest); $("close-builder").addEventListener("click", () => $("request-builder").classList.add("hidden")); $("refresh-requests").addEventListener("click", loadRequests); $("refresh-templates").addEventListener("click", loadTemplates);
loadRecords().catch((error) => { $("records").innerHTML = `<div class="alert error">${esc(error.message)}</div>`; });
