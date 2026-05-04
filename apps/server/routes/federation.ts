/**
 * Federation API routes — proxy to federation-mcp Edge Function.
 *
 * GET  /api/federation/peers    → list_peers
 * POST /api/federation/peers    → add_peer ({ name, brain_url, access_key })
 * DELETE /api/federation/peers  → remove_peer ({ name })
 * GET  /api/federation/search   → search_federated (?q=...&limit=10)
 * GET  /api/federation/stats    → stats_federated
 */
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { getNexusClient } from "../lib/config.ts";

const federation = new Hono();

federation.get("/peers", async (c) => {
  const nexus = getNexusClient();
  const text = await nexus.listPeers();
  return c.json({ text });
});

federation.post("/peers", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (
    !body ||
    typeof body.name !== "string" ||
    typeof body.brain_url !== "string" ||
    typeof body.access_key !== "string"
  ) {
    throw new HTTPException(400, {
      message: "name, brain_url, and access_key are required",
    });
  }

  const nexus = getNexusClient();
  const text = await nexus.addPeer(body.name, body.brain_url, body.access_key);
  return c.json({ ok: true, text });
});

federation.delete("/peers", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body.name !== "string") {
    throw new HTTPException(400, { message: "name is required" });
  }

  const nexus = getNexusClient();
  const text = await nexus.removePeer(body.name);
  return c.json({ ok: true, text });
});

federation.get("/search", async (c) => {
  const q = c.req.query("q");
  if (!q) throw new HTTPException(400, { message: "q parameter required" });

  const limit = parseInt(c.req.query("limit") ?? "10", 10);
  const nexus = getNexusClient();
  const text = await nexus.searchFederated(q, limit);
  return c.json({ query: q, text });
});

federation.get("/stats", async (c) => {
  const nexus = getNexusClient();
  const text = await nexus.statsFederated();
  return c.json({ text });
});

export { federation };
