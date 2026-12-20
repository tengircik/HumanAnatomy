import { defineConfig } from "@playwright/test";
const firefox = process.env.ATLAS_BROWSER === "firefox";
export default defineConfig({
  workers: 1,
  timeout: 90000,
  use: {
    browserName: firefox ? "firefox" : "chromium",
    channel: firefox || process.env.CI ? undefined : "msedge",
    baseURL: "http://127.0.0.1:5194",
    viewport: { width: 1440, height: 900 },
    launchOptions: firefox ? {} : { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --port 5194 --strictPort",
    url: "http://127.0.0.1:5194",
  },
});
