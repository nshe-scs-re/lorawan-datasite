const app = require("./src/app");

// 3001 so it can run next to the login-asset-api (3000) locally
const PORT = process.env.PORT || 3001;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`API running on port ${PORT}`);
});