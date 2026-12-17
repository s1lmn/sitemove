import { defineConfig, devices } from "@playwright/test";
const executablePath = process.env.CHROMIUM_EXECUTABLE;
const launchOptions = executablePath ? { executablePath, args: ["--disable-dev-shm-usage"] } : {};
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4175",
    trace: "retain-on-failure",
    launchOptions,
  },
  webServer: {
    command: "npm start",
    url: "http://127.0.0.1:4175",
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop-chromium", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], browserName: "chromium" } },
  ],
});
