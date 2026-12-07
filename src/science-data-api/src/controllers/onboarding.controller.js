const onboardingRepository = require("../repositories/onboarding.repository");
const scsreRepository = require("../repositories/scsre.repository");

const PENDING = 0;
const APPROVED = 1;
const DENIED = 2;

// Request ids come from the URL, so make sure it's a positive whole number.
function parseRequestId(value) {
    const requestId = Number(value);
    return Number.isInteger(requestId) && requestId > 0 ? requestId : null;
}

// Store a new onboard request (OnboardSensorRequest.convertToJson() should be in the request body).
function submitRequest(req, res) {
    try {
        const requestId = onboardingRepository.createRequest(req.body);

        res.status(201).json({
            request_id: requestId,
            status_id: PENDING
        });
    } catch (error) {
        if (error.code?.startsWith("SQLITE_CONSTRAINT")) {
            return res.status(409).json({
                error: "Request conflicts with an existing onboard request"
            });
        }

        console.error("Error submitting onboard request:", error);
        res.status(500).json({
            error: "Failed to submit onboard request"
        });
    }
}

// Approve (1), deny (2) or reset to pending (0) a request. { "status": n } in the request body.
function updateRequestStatus(req, res) {
    try {
        const requestId = parseRequestId(req.params.requestId);
        if (!requestId) {
            return res.status(400).json({
                error: "Request id must be a positive integer"
            });
        }

        const { status } = req.body ?? {};
        if (![PENDING, APPROVED, DENIED].includes(status)) {
            return res.status(400).json({
                error: `Status value is not valid. Was ${status}, should be 0, 1, or 2`
            });
        }

        const changed = onboardingRepository.updateRequestStatus(requestId, status);
        if (changed === 0) {
            return res.status(404).json({
                error: "Onboard request not found"
            });
        }

        res.json({
            request_id: requestId,
            status_id: status
        });

    } catch (error) {
        console.error("Error updating onboard request status:", error);
        res.status(500).json({
            error: "Failed to update onboard request status"
        });
    }
}

// Send an approved request to the SCS-RE database.
async function registerSensor(req, res) {
    try {
        const requestId = parseRequestId(req.params.requestId);
        if (!requestId) {
            return res.status(400).json({
                error: "Request id must be a positive integer"
            });
        }

        if (!scsreRepository.isConfigured()) {
            return res.status(503).json({
                error: "SCS-RE database is not configured"
            });
        }

        const sensor = onboardingRepository.getApprovedRequest(requestId);
        if (!sensor) {
            return res.status(404).json({
                error: "No approved onboard request found with that id"
            });
        }

        const deviceId = await scsreRepository.registerSensor(sensor);

        res.status(201).json({
            request_id: requestId,
            device_id: deviceId
        });

    } catch (error) {
        console.error("Error registering sensor with SCS-RE:", error);
        res.status(500).json({
            error: "Failed to register sensor"
        });
    }
}

module.exports = {
    submitRequest,
    updateRequestStatus,
    registerSensor
};
