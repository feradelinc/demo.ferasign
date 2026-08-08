const axios = require("axios");

class FeraSignError extends Error {
  constructor(message, { status = 500, code = null, details = null, service = "FeraSign API" } = {}) {
    super(message);
    this.name = "FeraSignError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.service = service;
  }
}

function cleanUrl(value) { return String(value || "").trim().replace(/\/+$/, ""); }
function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (/token|secret|password|api.?key|authorization/i.test(key)) return [key, "[redacted]"];
    return [key, redact(item)];
  }));
}

class FeraSignClient {
  constructor({ apiUrl, authUrl, apiKey, instance, onTrace = () => {} } = {}) {
    this.apiUrl = cleanUrl(apiUrl);
    this.authUrl = cleanUrl(authUrl || apiUrl);
    this.apiKey = apiKey;
    this.instance = instance;
    this.token = null;
    this.onTrace = onTrace;
  }

  trace(entry) {
    this.onTrace({ ...entry, at: new Date().toISOString(), request: redact(entry.request), response: redact(entry.response) });
  }

  async authenticate() {
    if (!this.authUrl || !this.apiKey || !this.instance) {
      throw new FeraSignError("FeraSign credentials are not configured.", { status: 503, code: "ferasign_credentials_missing", service: "FeraSign authentication" });
    }
    try {
      const response = await axios.post(`${this.authUrl}/api/v1/auth`, {}, { headers: { "x-api-key": this.apiKey, instance: this.instance }, timeout: 15000 });
      this.token = response.data?.token;
      if (!this.token) throw new Error("Authentication response did not include a token.");
      return this.token;
    } catch (error) {
      throw this.normalizeError(error, "FeraSign authentication failed.", "ferasign_authentication_failed");
    }
  }

  async request(method, requestPath, { data, params, responseType, retry = false } = {}) {
    if (!this.token) await this.authenticate();
    const url = `${this.apiUrl}${requestPath}`;
    const config = {
      method,
      url,
      params,
      data,
      responseType,
      timeout: 30000,
      headers: { "x-auth-token": this.token, instance: this.instance },
      validateStatus: () => true,
    };
    let response;
    try {
      response = await axios(config);
    } catch (error) {
      throw this.normalizeError(error, "FeraSign API is unavailable.", "ferasign_api_unavailable");
    }
    this.trace({
      method,
      path: requestPath,
      request: data || params || null,
      response: responseType === "arraybuffer"
        ? { bytes: response.data?.byteLength || 0, contentType: response.headers["content-type"] || null }
        : response.data,
    });
    if (response.status === 401) {
      this.token = null;
      if (retry) throw this.normalizeError({ response }, "FeraSign authentication expired.", "ferasign_authentication_expired");
      await this.authenticate();
      return this.request(method, requestPath, { data, params, responseType, retry: true });
    }
    if (response.status < 200 || response.status >= 300) {
      throw this.normalizeError({ response }, "FeraSign API request failed.", "ferasign_api_error");
    }
    return response;
  }

  normalizeError(error, fallback, code) {
    const data = error?.response?.data;
    const remote = data?.error;
    const message = remote?.message || data?.message || error?.message || fallback;
    return new FeraSignError(message, {
      status: error?.response?.status || error?.status || 502,
      code: remote?.code || data?.code || code,
      details: remote?.details || data?.details || null,
    });
  }

  async listTemplates() {
    const response = await this.request("GET", "/api/v1/signature/templates");
    return response.data?.items || [];
  }

  async getTemplate(templateId) {
    const response = await this.request("GET", `/api/v1/signature/templates/${encodeURIComponent(templateId)}`);
    return response.data?.item || null;
  }

  async getTemplatePreparation(templateId) {
    const response = await this.request("GET", `/api/v1/signature/templates/${encodeURIComponent(templateId)}/preparation`);
    return response.data?.item || null;
  }

  async getTemplateWithPreparation(templateId) {
    const [template, preparation] = await Promise.all([this.getTemplate(templateId), this.getTemplatePreparation(templateId)]);
    return { ...template, preparation };
  }

  async createRequest({ templateId, roleMappings, fields, foreignRecordId, title }) {
    const response = await this.request("POST", `/api/v1/signature/templates/${encodeURIComponent(templateId)}/use`, {
      data: {
        sourceApplication: "ferasign-custom-integration-demo",
        title: title || `Example CRM record ${foreignRecordId}`,
        displayName: title || `Example CRM record ${foreignRecordId}`,
        sourceSystem: "example-crm",
        apiClientId: "ferasign-custom-integration-demo-v1",
        metadata: { externalReference: foreignRecordId },
        roleMappings,
        data: fields,
      },
    });
    return response.data;
  }

  async getRequest(requestId) {
    const response = await this.request("GET", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}`);
    return response.data?.item || response.data;
  }

  async sendRequest(requestId) {
    const response = await this.request("POST", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}/send`, { data: {} });
    return response.data;
  }

  async getSigningLinks(requestId) {
    const response = await this.request("GET", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}/signing-links`);
    return response.data?.items || response.data?.signingLinks || response.data || [];
  }

  async getEvents(requestId) {
    const response = await this.request("GET", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}/events`);
    return response.data?.items || response.data?.events || response.data || [];
  }

  async getDocuments(requestId) {
    const response = await this.request("GET", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}/documents`);
    return response.data?.items || response.data?.documents || response.data || [];
  }

  async getCompletedDocument(requestId, documentId) {
    const response = await this.request("GET", `/api/v1/signature/envelopes/${encodeURIComponent(requestId)}/documents/${encodeURIComponent(documentId)}/completed-content`, { responseType: "arraybuffer" });
    return { contentType: response.headers["content-type"] || "application/pdf", data: response.data };
  }
}

module.exports = { FeraSignClient, FeraSignError, redact };
