/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      // text prints a table in the terminal, html writes coverage/index.html to browse
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/**/tests/**", "src/**/*.test.ts", "src/vite-env.d.ts"],
    },
  },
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
