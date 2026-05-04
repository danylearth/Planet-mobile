/**
 * GET /api/skills — list all skills from the Nexus skill_index table.
 * GET /api/skills/:id/content — get a single skill's full content by thought UUID.
 *
 * Queries skill_index via Supabase REST (PostgREST). No content parsing needed —
 * structured fields (name, description, source) live directly in the index.
 */
import { Hono } from "hono";
import { getConfig } from "../lib/config.ts";

export interface Skill {
  id: string;          // thought UUID
  name: string;
  description: string;
  source: string;
}

const skills = new Hono();

// List all skills from skill_index
skills.get("/", async (c) => {
  const config = getConfig();
  if (!config.supabase?.url || !config.supabase?.serviceRoleKey) {
    return c.json([]);
  }

  try {
    const url = `${config.supabase.url}/rest/v1/skill_index?select=thought_id,name,description,source,category&order=name&limit=500`;
    const resp = await fetch(url, {
      headers: {
        apikey: config.supabase.serviceRoleKey,
        Authorization: `Bearer ${config.supabase.serviceRoleKey}`,
      },
    });

    if (!resp.ok) {
      console.error(`Supabase skill_index query failed: ${resp.status}`);
      return c.json([]);
    }

    const rows = await resp.json();
    const results: Skill[] = (Array.isArray(rows) ? rows : []).map(
      (r: { thought_id: string; name: string; description: string; source: string }) => ({
        id: r.thought_id,
        name: r.name,
        description: r.description,
        source: r.source,
      }),
    );

    // Sort: Superpowers first, then Cowork, then alphabetically within each source
    const sourceOrder: Record<string, number> = {
      Superpowers: 0, Cowork: 1, Official: 2, Codex: 3, Local: 4, Higgsfield: 5, Arcads: 6, Brain: 7,
    };
    results.sort((a, b) => {
      const so = (sourceOrder[a.source] ?? 9) - (sourceOrder[b.source] ?? 9);
      if (so !== 0) return so;
      return a.name.localeCompare(b.name);
    });

    return c.json(results);
  } catch (err) {
    console.error("Skills route error:", err);
    return c.json([]);
  }
});

// Get single skill content by thought UUID
skills.get("/:id/content", async (c) => {
  const id = c.req.param("id");
  const config = getConfig();
  if (!config.supabase?.url || !config.supabase?.serviceRoleKey) {
    return c.json({ error: "Not configured" }, 500);
  }

  try {
    const url = `${config.supabase.url}/rest/v1/thoughts?select=id,content&id=eq.${id}&limit=1`;
    const resp = await fetch(url, {
      headers: {
        apikey: config.supabase.serviceRoleKey,
        Authorization: `Bearer ${config.supabase.serviceRoleKey}`,
      },
    });

    if (!resp.ok) return c.json({ error: "Query failed" }, 500);

    const rows = await resp.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return c.json({ error: "Skill not found" }, 404);

    return c.json({ id: row.id, content: row.content });
  } catch {
    return c.json({ error: "Could not read skill" }, 500);
  }
});

export { skills };
