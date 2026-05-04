/**
 * Brain API routes — proxy to Nexus MCP Edge Functions.
 *
 * GET  /api/brain/stats       → thought_stats
 * GET  /api/brain/search      → search_thoughts (query: ?q=...&limit=10)
 * GET  /api/brain/list        → list_thoughts (?limit=20&type=...&topic=...&person=...&days=...)
 * POST /api/brain/capture     → capture_thought ({ content, visibility })
 * POST /api/brain/visibility  → set_visibility ({ thought_id, visibility })
 */
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { getNexusClient } from "../lib/config.ts";

const brain = new Hono();

brain.get("/stats", async (c) => {
  const nexus = getNexusClient();
  const stats = await nexus.getStats();
  return c.json(stats);
});

brain.get("/stats/raw", async (c) => {
  const nexus = getNexusClient();
  const raw = await nexus.thoughtStats();
  return c.json({ text: raw });
});

brain.get("/search", async (c) => {
  const q = c.req.query("q");
  if (!q) throw new HTTPException(400, { message: "q parameter required" });

  const limit = parseInt(c.req.query("limit") ?? "10", 10);
  const threshold = parseFloat(c.req.query("threshold") ?? "0.15");

  const nexus = getNexusClient();
  const text = await nexus.searchThoughts(q, limit, threshold);
  return c.json({ query: q, text });
});

brain.get("/list", async (c) => {
  const limit = parseInt(c.req.query("limit") ?? "20", 10);
  const type = c.req.query("type") || undefined;
  const topic = c.req.query("topic") || undefined;
  const person = c.req.query("person") || undefined;
  const days = c.req.query("days") ? parseInt(c.req.query("days")!, 10) : undefined;

  const nexus = getNexusClient();
  const text = await nexus.listThoughts({ limit, type, topic, person, days });
  return c.json({ text });
});

brain.post("/capture", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body.content !== "string" || body.content.length === 0) {
    throw new HTTPException(400, { message: "content is required" });
  }

  const visibility = body.visibility === "shared" ? "shared" : "private";
  const nexus = getNexusClient();
  const text = await nexus.captureThought(body.content, visibility);
  return c.json({ ok: true, text });
});

brain.post("/visibility", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body.thought_id !== "string" || !body.visibility) {
    throw new HTTPException(400, {
      message: "thought_id and visibility are required",
    });
  }

  const nexus = getNexusClient();
  const text = await nexus.setVisibility(body.thought_id, body.visibility);
  return c.json({ ok: true, text });
});

export { brain };
