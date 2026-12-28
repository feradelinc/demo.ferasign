function mapRecordToTemplateData(record, person) {
  if (!record || !person) throw new Error("Example CRM record and customer are required.");
  return {
    customer_name: `${person.firstName} ${person.lastName}`,
    customer_email: person.email,
    engagement_number: record.number,
    engagement_amount: record.amount,
    effective_date: record.effectiveDate,
  };
}

module.exports = { mapRecordToTemplateData };
