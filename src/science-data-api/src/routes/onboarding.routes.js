const express = require("express");
const router = express.Router();

const onboardingController = require("../controllers/onboarding.controller");

// Submit a new json onboard request
router.post("/requests", onboardingController.submitRequest);

// Approve (1), deny (2) or reset to pending (0)
router.patch("/requests/:requestId/status", onboardingController.updateRequestStatus);

// Send an approved request to the SCS-RE database
router.post("/requests/:requestId/register", onboardingController.registerSensor);

module.exports = router;