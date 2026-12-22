import { defineConfig } from "@playwright/test";
import pwa from "./playwright.pwa.config";

export default defineConfig(pwa, {
  grep: /keyboard draft correction/,
  workers: 1,
  timeout: 90000,
  use: {
    headless: false,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--force-renderer-accessibility", "--ozone-platform=x11"],
      slowMo: 500,
    },
  },
});
