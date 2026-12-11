const express = require("express");

const sensorsRoutes = require("./routes/sensors.routes");
const projectsRoutes = require("./routes/projects.routes");

const app = express();

app.use(express.json());

// Nick fixed startup: onboarding is served by the separate Go onboarding-api service.
app.use("/api/sensors", sensorsRoutes);
app.use("/api/projects", projectsRoutes);

// api health check
app.get("/", (req, res) => {
    res.send("LoRaWAN Science Data API is running!");
});

module.exports = app;