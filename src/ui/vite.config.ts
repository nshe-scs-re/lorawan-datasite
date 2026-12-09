import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      // Must come before "/api" so onboarding and sensor calls go to the science-data-api
      "/api/onboarding": {
        target: "http://localhost:8081",
        changeOrigin: true,
      },
      "/api/sensors": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        //rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
