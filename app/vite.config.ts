import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Keys never go in `define`: the browser calls the app's own /api, and the server reads its key from env.
export default defineConfig({
  plugins: [react()],
  server: { host: "0.0.0.0", port: 3000, allowedHosts: true },
});
