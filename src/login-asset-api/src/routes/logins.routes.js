const express = require("express");
const router = express.Router();

const loginController = require("../controllers/logins.controller");

// Log in (email and password in the JSON body)
router.post("/", loginController.login);

// Create a new user (first_name, last_name, email, password in the JSON body)
router.post("/register", loginController.register);

module.exports = router;
