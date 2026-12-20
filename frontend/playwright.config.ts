import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  webServer: [
    { command: "pnpm dev --host 127.0.0.1 --strictPort", port: 5173 },
    ...(process.env.TEST_DJANGO_PROXY
      ? [
          {
            command:
              "uv run --locked backend/manage.py runserver 127.0.0.1:8000 --noreload",
            cwd: "..",
            url: "http://127.0.0.1:8000/api/v1/ready/",
          },
        ]
      : []),
  ],
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
