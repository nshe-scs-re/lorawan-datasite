// For onboard request db connection
const Database = require("better-sqlite3");
const path = require("node:path");

const dbPath = process.env.DB_PATH || path.resolve(
    __dirname,
    "../../db/onboarding_requests/onboarding_request.db"
);

const db = new Database(dbPath);
// Enable foreign key enforcement.
db.pragma("foreign_keys = ON");

module.exports = db;