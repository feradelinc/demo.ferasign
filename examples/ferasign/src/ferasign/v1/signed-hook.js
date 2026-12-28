const { createHmac, timingSafeEqual } = require("node:crypto");

function verifySignedEnvelopeDispatch({ rawBody, headers, secret, keys = {}, productInstanceUuid, now = Date.now() }) {
  if (!Buffer.isBuffer(rawBody) || rawBody.length > 16_384) return null;
  const timestamp = headers["x-feradel-hook-timestamp"];
  const signature = headers["x-feradel-hook-signature"];
  const keyId = headers["x-feradel-hook-key-id"];
  const keyed = keyId !== undefined;
  if (headers["x-feradel-service"] !== "feradel.hooks.api" || !/^\d{10}$/.test(timestamp)
      || !(keyed ? /^v2=[a-f0-9]{64}$/ : /^v1=[a-f0-9]{64}$/).test(signature)
      || (keyed && (typeof keyId !== "string" || !/^[a-z0-9][a-z0-9_-]{0,31}$/.test(keyId)))
      || Math.abs(Math.floor(now / 1000) - Number(timestamp)) > 300) return null;

  const entry = keyed && keys && Object.hasOwn(keys, keyId) ? keys[keyId] : null;
  const available = entry && (entry.acceptUntil === undefined || Date.parse(entry.acceptUntil) > now);
  const signingSecret = keyed ? (available ? entry.secret : null) : secret;
  if (typeof signingSecret !== "string" || signingSecret.length < 32) return null;
  const digest = createHmac("sha256", signingSecret).update(keyed ? `${timestamp}.${keyId}.` : `${timestamp}.`).update(rawBody).digest();
  if (!timingSafeEqual(digest, Buffer.from(signature.slice(3), "hex"))) return null;
  let event;
  try { event = JSON.parse(rawBody.toString("utf8")); }
  catch { return null; }
  const { data } = event || {};
  if (event?.type !== "ferasign.envelope.sent" || data?.eventVersion !== 1 || data.producer !== "feradel.sign.api"
      || !productInstanceUuid || data.productInstanceUuid !== productInstanceUuid
      || data.eventId !== headers["x-feradel-event-id"] || typeof data.eventId !== "string"
      || typeof data.aggregateUuid !== "string" || data.aggregateType !== "envelope") return null;
  return { eventId: data.eventId, envelopeUuid: data.aggregateUuid };
}

module.exports = { verifySignedEnvelopeDispatch };
