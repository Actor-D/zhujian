import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 40000,
  use: {
    channel: "msedge",
    baseURL: process.env.PLAYWRIGHT_URL || "http://127.0.0.1:3117",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
  },
});
