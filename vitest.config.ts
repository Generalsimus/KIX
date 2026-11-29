import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import kix from "./src/plugin/vite.ts";

export default defineConfig({
  plugins: [kix({ svg: true })],
  resolve: {
    // KIX_DIST=1: test the published runtime bundle (with shortened internal names).
    alias: {
      kix: fileURLToPath(new URL(process.env.KIX_DIST ? "./dist/runtime/index.js" : "./src/runtime/index.ts", import.meta.url)),
    },
  },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.{ts,tsx}"],
  },
});
