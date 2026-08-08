function roleMapping(role, person) {
  if (!role?.id) throw new Error("A FeraSign template role is required.");
  if (!person?.email) throw new Error("The mapped signer must have an email address.");
  return {
    roleUuid: role.id,
    name: `${person.firstName} ${person.lastName}`,
    email: person.email,
  };
}

function integrationRecord({ foreignRecordId, request, templateId }) {
  const now = new Date().toISOString();
  return {
    id: `integration-${request.id}`,
    foreignRecordId,
    feraSignRequestId: request.id,
    templateId,
    createdAt: now,
    updatedAt: now,
    status: request.status || "draft",
    signers: request.signers || [],
    signingLinks: request.signingLinks || [],
    events: request.events || [],
    documents: request.documents || [],
  };
}

module.exports = { integrationRecord, roleMapping };
