const express = require("express");

const sensorsRoutes = require("./routes/sensors.routes");

const app = express();

app.use(express.json());

// Nick fixed startup: onboarding is served by the separate Go onboarding-api service.
app.use("/api/sensors", sensorsRoutes);

// api health check
app.get("/", (req, res) => {
    res.send("LoRaWAN Science Data API is running!");
});

module.exports = app;