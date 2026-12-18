import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: {
    command:
      process.platform === "win32"
        ? '"..\\.venv\\Scripts\\python.exe" -m uvicorn backend.web:app --app-dir .. --port 8027'
        : "../.venv/bin/python -m uvicorn backend.web:app --app-dir .. --port 8027",
    url: "http://127.0.0.1:8027/",
    timeout: 120000,
    env: { NUTRI_DB: "test-results/isolated.sqlite" },
  },
  testDir: "e2e",
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: "http://127.0.0.1:8027",
    channel:
      process.env.BROWSER_CHANNEL ||
      (process.platform === "win32" ? "msedge" : undefined),
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
});
