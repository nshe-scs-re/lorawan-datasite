const express = require("express");
const router = express.Router();

const loginController = require("../controllers/logins.controller");

// Log in (email and password in the JSON body)
router.post("/", loginController.login);

module.exports = router;
