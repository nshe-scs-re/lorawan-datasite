const express = require("express");

const assetRoutes = require("./routes/assets.routes");
const loginRoutes = require("./routes/logins.routes");

const app = express();

app.use(express.json());

app.use("/api/assets", assetRoutes);
app.use("/api/logins", loginRoutes);

// api health check
app.get("/", (req, res) => {
    res.send("LoRaWAN DataSite API is running!");
});

module.exports = app;