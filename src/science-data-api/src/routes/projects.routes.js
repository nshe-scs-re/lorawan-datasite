const express = require("express");
const router = express.Router();

const projectsController = require("../controllers/projects.controller");

// Retrieve every unique project name
router.get("/names", projectsController.getProjectNames);

module.exports = router;
