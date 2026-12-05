import { defineConfig, devices } from "@playwright/test";
const live = process.env.SITE_URL;
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: live ?? "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--disable-webgl", "--disable-webgl2", "--disable-dev-shm-usage"],
    },
  },
  projects: process.env.ERA_WEBKIT
    ? [
        {
          name: "webkit-mobile",
          testMatch: "era-edge.spec.ts",
          use: {
            ...devices["iPhone 13"],
            viewport: { width: 390, height: 844 },
            launchOptions: { args: [] },
          },
        },
      ]
    : [
        {
          name: "desktop",
          use: {
            ...devices["Desktop Chrome"],
            viewport: { width: 1440, height: 900 },
          },
        },
        {
          name: "tablet",
          use: {
            ...devices["Desktop Chrome"],
            viewport: { width: 768, height: 1024 },
            hasTouch: true,
          },
        },
        {
          name: "mobile",
          use: {
            ...devices["Desktop Chrome"],
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
          },
        },
      ],
  webServer: live
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4173",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env.CI,
        timeout: 30000,
      },
});
