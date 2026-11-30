/**
 * The console's HTTP server: Express for /api, Vite middleware in dev, static dist/ in production.
 * A thin shell (humble object) over server/api.ts, which holds the logic and the tests. Google AI Studio may
 * rewrite this file; keep the rule: keys come from the server's env only (RETELL_READ_KEY), never the browser.
 */
import express from "express";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createApi } from "./api.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";

const app = express();
const api = createApi({ env: process.env });

app.get("/api/health", (_req, res) => {
  res.json(api.health());
});

app.get("/api/agents", async (_req, res) => {
  const out = await api.agents();
  res.status(out.status).json(out.body);
});

app.get("/api/agents-with-scripts", async (_req, res) => {
  const out = await api.agentsWithScripts();
  res.status(out.status).json(out.body);
});

app.get("/api/agents/:id", async (req, res) => {
  const out = await api.agentDetail(req.params.id);
  res.status(out.status).json(out.body);
});

app.get("/api/batches", async (_req, res) => {
  const out = await api.batches();
  res.status(out.status).json(out.body);
});

app.get("/api/batches/:id/validate", async (req, res) => {
  const out = await api.validateBatch(req.params.id);
  res.status(out.status).json(out.body);
});

app.get("/api/audit", async (_req, res) => {
  const out = await api.audit();
  res.status(out.status).json(out.body);
});

app.get("/api/gates", async (_req, res) => {
  const out = await api.gates();
  res.status(out.status).json(out.body);
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(join(ROOT, "dist")));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(join(ROOT, "dist", "index.html"));
  });
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(PORT, HOST, () => {
  console.log(`Voice ops console on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
});
