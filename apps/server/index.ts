/**
 * Planet server — Bun + Hono backend.
 *
 * Proxies brain operations to Nexus MCP Edge Functions, hosts DOT
 * (Claude Agent SDK) chat, and serves federation management.
 *
 * Architecture mirrors Canvas's apps/server — same stack, same patterns.
 */
import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { brain } from "./routes/brain.ts";
import { chat } from "./routes/chat.ts";
import { federation } from "./routes/federation.ts";
import { graph } from "./routes/graph.ts";
import { skills } from "./routes/skills.ts";

const app = new Hono();

app.use(logger());
app.use(
  "/api/*",
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  }),
);

// Routes
app.route("/api/brain", brain);
app.route("/api/chat", chat);
app.route("/api/federation", federation);
app.route("/api/graph", graph);
app.route("/api/skills", skills);

// Health check
app.get("/api/health", (c) => c.json({ ok: true, service: "planet-server" }));

// Error handling
app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  console.error(err);
  return c.json({ error: "Internal Server Error" }, 500);
});

app.notFound((c) => c.json({ error: "Not Found" }, 404));

const PORT = Number(process.env.PORT ?? 3001);
console.log(`Planet server starting on port ${PORT}...`);

export default {
  port: PORT,
  fetch: app.fetch,
  idleTimeout: 255, // max Bun allows — needed for SSE streaming
};
