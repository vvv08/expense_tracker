import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  // Multi-user flows against the hosted database: allow for network round trips.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL,
    trace: "on-first-retry",
    // Fail a stuck click with a clear error instead of waiting for the test timeout.
    actionTimeout: 15_000,
  },
  // Mobile first: phones and tablets, then desktop. All run in Chromium.
  projects: [
    { name: "phone-android", use: { ...devices["Pixel 7"] } },
    {
      name: "phone-iphone",
      use: { ...devices["iPhone 15"], browserName: "chromium" },
    },
    {
      name: "tablet-ipad",
      use: { ...devices["iPad (gen 11)"], browserName: "chromium" },
    },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "pnpm dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
