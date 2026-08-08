const fs = require("node:fs");
const path = require("node:path");

const file = path.join(__dirname, "../../data/integrations.json");

function read() {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function write(items) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

function list() { return read(); }
function findById(id) { return read().find((item) => item.id === id) || null; }
function findByForeignRecordId(foreignRecordId) { return read().find((item) => item.foreignRecordId === foreignRecordId) || null; }

function upsert(item) {
  const items = read();
  const index = items.findIndex((current) => current.id === item.id);
  if (index === -1) items.unshift(item);
  else items[index] = item;
  write(items);
  return item;
}

module.exports = { findByForeignRecordId, findById, list, upsert };
