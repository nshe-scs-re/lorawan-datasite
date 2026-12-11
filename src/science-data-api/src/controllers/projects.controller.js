const projectsRepository = require("../repositories/projects.repository");
const scsreRepository = require("../repositories/scsre.repository");

// Retrieve every unique project name as an array of strings
async function getProjectNames(req, res) {
    try {
        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        res.json(await projectsRepository.getAllProjectNames());

    } catch (error) {
        console.error("Error retrieving project names:", error);
        res.status(500).json({
            error: "Failed to retrieve project names"
        });
    }
}

module.exports = {
    getProjectNames
};
