const assert = require("node:assert/strict");
const { createHmac, randomUUID } = require("node:crypto");
const test = require("node:test");
const { verifySignedEnvelopeDispatch } = require("../src/ferasign/v1/signed-hook");

test("signed callbacks validate exact bytes and keep the producer identity across replay", () => {
  const secret = "synthetic-reference-application-key";
  const productInstanceUuid = randomUUID(), eventId = randomUUID(), envelopeUuid = randomUUID();
  const now = Date.now();
  const timestamp = String(Math.floor(now / 1000));
  const rawBody = Buffer.from(JSON.stringify({ type: "ferasign.envelope.sent", data: {
    eventId, eventVersion: 1, producer: "feradel.sign.api", productInstanceUuid, aggregateUuid: envelopeUuid, aggregateType: "envelope",
  } }));
  const headers = {
    "x-feradel-service": "feradel.hooks.api",
    "x-feradel-hook-timestamp": timestamp,
    "x-feradel-hook-signature": `v1=${createHmac("sha256", secret).update(timestamp).update(".").update(rawBody).digest("hex")}`,
    "x-feradel-event-id": eventId,
    "x-feradel-hook-id": randomUUID(),
  };
  const request = { rawBody, headers, secret, productInstanceUuid, now };
  assert.deepEqual(verifySignedEnvelopeDispatch(request), { eventId, envelopeUuid });
  assert.deepEqual(verifySignedEnvelopeDispatch({ ...request, headers: { ...headers, "x-feradel-hook-id": randomUUID() } }), { eventId, envelopeUuid });
  assert.equal(verifySignedEnvelopeDispatch({ ...request, rawBody: Buffer.concat([rawBody, Buffer.from(" ")]) }), null);
  assert.equal(verifySignedEnvelopeDispatch({ ...request, productInstanceUuid: randomUUID() }), null);
  assert.equal(verifySignedEnvelopeDispatch({ ...request, now: now + 301_000 }), null);
});
