import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
const database = `sqlite:///${path.resolve(".e2e/e2e.sqlite")}`;
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  maxFailures: process.env.CI ? 3 : 0,
  timeout: 60000,
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/results.json" }],
    ["html", { open: "never" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:8444",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } },
    },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command:
        "python ../scripts/prepare_e2e.py && cd ../backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8001",
      env: { DATABASE_URL: database, RR_ALLOWED_ORIGINS: "http://127.0.0.1:8444" },
      url: "http://127.0.0.1:8001/api/health",
      reuseExistingServer: false,
    },
    {
      command: "pnpm dev --port 8444",
      env: { FIGMA_DEV_SERVER_HOST: "127.0.0.1", API_PROXY_TARGET: "http://127.0.0.1:8001" },
      url: "http://127.0.0.1:8444",
      reuseExistingServer: false,
    },
  ],
});
