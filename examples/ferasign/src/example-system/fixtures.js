const people = [
  {
    id: "person-1001",
    firstName: "Jordan",
    lastName: "Taylor",
    email: "jordan.taylor@example.com",
    phone: "703-555-0101",
  },
  {
    id: "person-1002",
    firstName: "Riley",
    lastName: "Chen",
    email: "riley.chen@example.com",
    phone: "703-555-0102",
  },
  {
    id: "person-1003",
    firstName: "Morgan",
    lastName: "Patel",
    email: "morgan.patel@example.com",
    phone: "703-555-0103",
  },
];

const records = [
  {
    id: "record-2001",
    number: "ACME-2026-001",
    title: "Consulting Engagement",
    customerId: "person-1001",
    accountManager: "Alex Morgan",
    amount: 12500,
    effectiveDate: "2026-08-01",
  },
  {
    id: "record-2002",
    number: "ACME-2026-002",
    title: "Implementation Statement of Work",
    customerId: "person-1002",
    accountManager: "Sam Rivera",
    amount: 8400,
    effectiveDate: "2026-08-15",
  },
  {
    id: "record-2003",
    number: "ACME-2026-003",
    title: "Annual Support Renewal",
    customerId: "person-1003",
    accountManager: "Jamie Lee",
    amount: 3600,
    effectiveDate: "2026-09-01",
  },
];

function personForRecord(record) {
  return people.find((person) => person.id === record?.customerId) || null;
}

function recordView(record) {
  return record ? { ...record, customer: personForRecord(record) } : null;
}

module.exports = { people, records, personForRecord, recordView };
