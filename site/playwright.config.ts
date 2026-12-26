import { defineConfig, devices } from "@playwright/test";

// Runs against a production build (`pnpm build` first).
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // CI's runner has 4 cores, of which Playwright would take half.
  workers: process.env.CI ? 4 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3100",
    // Not UTC, and with daylight saving, so a test that only passes in UTC fails here too.
    timezoneId: "Europe/Berlin",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Only the pointer and cross tests, where browsers differ, so CI stays quick.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, grep: /@cross-browser/ },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, grep: /@cross-browser/ },
  ],
  webServer: {
    command: "pnpm start --port 3100",
    url: "http://localhost:3100",
    // Never test a server left running from an older build.
    reuseExistingServer: false,
  },
});
