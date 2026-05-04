/**
 * Graph API route — serves entity + edge data for the knowledge graph visualization.
 *
 * Uses supabase db query via the Nexus MCP's underlying database.
 * For v1, we query via a custom MCP-style call or direct fetch.
 *
 * GET /api/graph/data → { entities: [...], edges: [...] }
 */
import { Hono } from "hono";
import { getConfig } from "../lib/config.ts";

const graph = new Hono();

/** Paginated Supabase REST fetch — works around max-rows=1000 limit */
async function fetchAllRows(
  url: string,
  apikey: string,
  pageSize = 1000,
): Promise<unknown[]> {
  const results: unknown[] = [];
  let offset = 0;
  while (true) {
    const resp = await fetch(url, {
      headers: {
        apikey,
        Authorization: `Bearer ${apikey}`,
        Range: `${offset}-${offset + pageSize - 1}`,
        Prefer: "count=exact",
      },
    });
    if (!resp.ok) break;
    const rows: unknown[] = await resp.json();
    results.push(...rows);
    // Check Content-Range to see if we got everything
    const range = resp.headers.get("content-range"); // e.g. "0-999/2076"
    if (!range || rows.length < pageSize) break;
    const total = parseInt(range.split("/")[1], 10);
    offset += pageSize;
    if (offset >= total) break;
  }
  return results;
}

/** Fetch entities via Supabase REST API */
async function fetchEntities(): Promise<unknown[]> {
  const config = getConfig();
  if (!config.supabase?.url || !config.supabase?.serviceRoleKey) return [];
  return fetchAllRows(
    `${config.supabase.url}/rest/v1/entities?select=id,entity_type,canonical_name,normalized_name,aliases&order=entity_type,canonical_name`,
    config.supabase.serviceRoleKey,
  );
}

/** Fetch edges via Supabase REST API */
async function fetchEdges(): Promise<unknown[]> {
  const config = getConfig();
  if (!config.supabase?.url || !config.supabase?.serviceRoleKey) return [];
  return fetchAllRows(
    `${config.supabase.url}/rest/v1/edges?select=id,from_entity_id,to_entity_id,relation,support_count,confidence&order=support_count.desc`,
    config.supabase.serviceRoleKey,
  );
}

graph.get("/data", async (c) => {
  const [entities, edges] = await Promise.all([fetchEntities(), fetchEdges()]);
  return c.json({ entities, edges });
});

export { graph };
