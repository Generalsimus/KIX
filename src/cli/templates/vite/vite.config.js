import { defineConfig } from "vite";
import kix from "kix/vite";

export default defineConfig({
  plugins: [kix({ svg: true })],
  server: { port: 2206 },
});
