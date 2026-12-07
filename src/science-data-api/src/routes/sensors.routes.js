const express = require("express");
const router = express.Router();

const sensorsController = require("../controllers/sensors.controller");
const dataController = require("../controllers/data.controller");

// Retrieve all sensors, or the sensors inside a box (?longMin=&longMax=&latMin=&latMax=)
router.get("/", sensorsController.getSensors);

// Retrieve a specific sensor
router.get("/:devEUI", sensorsController.getSensorByDevEUI);

// Retrieve the most recent reading for a sensor
router.get("/:devEUI/data/latest", dataController.getLatestData);

// Retrieve a sensor's readings in a date range (?minDate=&maxDate= as ISO dates)
router.get("/:devEUI/data", dataController.getDataInDateRange);

module.exports = router;
