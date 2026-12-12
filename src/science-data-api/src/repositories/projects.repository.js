const pool = require("../../scsre_db");

// Retrieve every unique project name, sorted A-Z.
// Used to fill the project dropdown on the onboarding request form.
async function getAllProjectNames() {
    const result = await pool.query(`
        SELECT DISTINCT project_name
        FROM project
        WHERE project_name IS NOT NULL AND project_name <> ''
        ORDER BY project_name
    `);

    return result.rows.map((row) => row.project_name);
}

module.exports = {
    getAllProjectNames
};
