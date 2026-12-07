const express = require("express");

const onboardingRoutes = require("./routes/onboarding.routes");
const sensorsRoutes = require("./routes/sensors.routes");

const app = express();

app.use(express.json());

app.use("/api/onboarding", onboardingRoutes);
app.use("/api/sensors", sensorsRoutes);

// api health check
app.get("/", (req, res) => {
    res.send("LoRaWAN Science Data API is running!");
});

module.exports = app;