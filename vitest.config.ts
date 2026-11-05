import path from "node:path";
import { defineConfig } from "vitest/config";

// Pure-function tests only (see src/lib/*.test.ts). Deliberately NOT built from
// vite.config.ts: no router/React/Tailwind plugins, because nothing under test renders.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
