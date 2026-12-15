import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3100);

const testServerEnv = Object.fromEntries(
  Object.entries({
    ...process.env,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
    RATE_LIMITS: "off",
    EMAIL_TRANSPORT: "log",
    INVOICE_PAYONEER_EMAIL: "payoneer-test@example.com",
    INVOICE_BANK_NAME: "Test Bank",
    INVOICE_BANK_ACCOUNT_TITLE: "Test Account",
    INVOICE_BANK_IBAN: "PK00TEST0000000000000000",
  }).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    env: testServerEnv,
    timeout: 120_000,
  },
});
