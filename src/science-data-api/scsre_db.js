// For SCS-RE science database connection (PostgreSQL)

const { Pool } = require("pg");

const {
    SCSRE_DB_HOST,
    SCSRE_DB_PORT,
    SCSRE_DB_NAME,
    SCSRE_DB_USER,
    SCSRE_DB_PASSWORD,
    SCSRE_DB_SSL
} = process.env;

let pool = null;

if (SCSRE_DB_HOST && SCSRE_DB_NAME && SCSRE_DB_USER && SCSRE_DB_PASSWORD) {
    pool = new Pool({
        host: SCSRE_DB_HOST,
        port: Number(SCSRE_DB_PORT) || 5432,
        database: SCSRE_DB_NAME,
        user: SCSRE_DB_USER,
        password: SCSRE_DB_PASSWORD,
        // SSL is on unless SCSRE_DB_SSL is "false"
        ssl: SCSRE_DB_SSL === "false" ? false : { rejectUnauthorized: true }
    });

    pool.on("error", (error) => {
        console.error("SCS-RE database pool error:", error);
    });
}

module.exports = pool;