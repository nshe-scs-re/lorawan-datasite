const sensorsRepository = require("../repositories/sensors.repository");
const scsreRepository = require("../repositories/scsre.repository");

// Retrieve every sensor, or only the sensors inside a box when
// longMin, longMax, latMin and latMax are all given as query params.
async function getSensors(req, res) {
    try {
        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        const { longMin, longMax, latMin, latMax } = req.query;
        const bounds = [longMin, longMax, latMin, latMax];

        if (bounds.every((value) => value === undefined)) {
            return res.json(await sensorsRepository.getAllSensors());
        }

        const numbers = bounds.map(Number);
        if (bounds.some((value) => value === undefined) || numbers.some(Number.isNaN)) {
            return res.status(400).json({
                error: "longMin, longMax, latMin and latMax must all be numbers"
            });
        }

        res.json(await sensorsRepository.getSensorsWithinRange(...numbers));

    } catch (error) {
        console.error("Error retrieving sensors:", error);
        res.status(500).json({
            error: "Failed to retrieve sensors"
        });
    }
}

// Retrieve a specific sensor by devEUI
async function getSensorByDevEUI(req, res) {
    try {
        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        const { devEUI } = req.params;

        const sensor = await sensorsRepository.getSensorByDevEUI(devEUI);

        if (!sensor) {
            return res.status(404).json({
                error: `No deployed sensor found with devEUI ${devEUI}`
            });
        }

        res.json(sensor);

    } catch (error) {
        console.error("Error retrieving sensor:", error);
        res.status(500).json({
            error: "Failed to retrieve sensor"
        });
    }
}

module.exports = {
    getSensors,
    getSensorByDevEUI
};
