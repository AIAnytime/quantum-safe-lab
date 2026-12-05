import { defineConfig } from "vite";
import { askHandler } from "./server/ask.js";

// The /api/ask route runs inside the Vite server (dev and preview), so the
// API key from ../.env stays on the server and never reaches the browser.
const apiPlugin = {
  name: "pq-lab-api",
  configureServer(server) {
    server.middlewares.use("/api/ask", askHandler);
  },
  configurePreviewServer(server) {
    server.middlewares.use("/api/ask", askHandler);
  },
};

export default defineConfig({
  plugins: [apiPlugin],
  server: { port: 5178, open: false },
  worker: { format: "es" },
});
