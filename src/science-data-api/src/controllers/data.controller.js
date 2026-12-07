const dataRepository = require("../repositories/data.repository");
const scsreRepository = require("../repositories/scsre.repository");

// Retrieve the most recent reading for a sensor
async function getLatestData(req, res) {
    try {
        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        const { devEUI } = req.params;

        const data = await dataRepository.getLatestData(devEUI);

        if (!data) {
            return res.status(404).json({
                error: `No data found for sensor ${devEUI}`
            });
        }

        res.json(data);

    } catch (error) {
        console.error("Error retrieving latest data:", error);
        res.status(500).json({
            error: "Failed to retrieve latest data"
        });
    }
}

// Retrieve a sensor's readings between the minDate and maxDate query params (inclusive), oldest first
async function getDataInDateRange(req, res) {
    try {
        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        const { devEUI } = req.params;
        const { minDate, maxDate } = req.query;

        if (Number.isNaN(Date.parse(minDate)) || Number.isNaN(Date.parse(maxDate))) {
            return res.status(400).json({
                error: "minDate and maxDate must be valid dates"
            });
        }

        res.json(await dataRepository.getDataInDateRange(devEUI, minDate, maxDate));

    } catch (error) {
        console.error("Error retrieving data in date range:", error);
        res.status(500).json({
            error: "Failed to retrieve data"
        });
    }
}

module.exports = {
    getLatestData,
    getDataInDateRange
};
