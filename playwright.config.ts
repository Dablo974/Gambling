import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const baseURL = "http://127.0.0.1:4190";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  use: {
    baseURL,
    channel: existsSync(
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    )
      ? "msedge"
      : undefined,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4190 --strictPort",
    url: baseURL,
  },
});

