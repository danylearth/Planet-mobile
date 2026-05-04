/**
 * backfill-skill-index.ts — Populate skill_index from existing skill thoughts.
 *
 * Usage: cd /Users/danyl/Github/Planet-mobile && bun run apps/server/scripts/backfill-skill-index.ts
 */
import { getConfig } from "../lib/config.ts";

const config = getConfig();
if (!config.supabase?.url || !config.supabase?.serviceRoleKey) {
  console.error("Supabase not configured in ~/.planet/config.json");
  process.exit(1);
}

const { url, serviceRoleKey } = config.supabase;
const headers = {
  apikey: serviceRoleKey,
  Authorization: `Bearer ${serviceRoleKey}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

// 1. Fetch all skill thoughts
console.log("Fetching skill thoughts...");
const resp = await fetch(
  `${url}/rest/v1/thoughts?select=id,content&metadata->>type=eq.skill&limit=500`,
  { headers },
);
const skills = await resp.json();
if (!Array.isArray(skills)) {
  console.error("Unexpected response:", skills);
  process.exit(1);
}
console.log(`Found ${skills.length} skill thoughts`);

// 2. Parse and upsert into skill_index
let inserted = 0;
for (const s of skills) {
  const name =
    s.content.match(/^SKILL:\s*(.+)$/m)?.[1]?.trim() ?? "Untitled";
  const description =
    s.content.match(/^DESCRIPTION:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const source =
    s.content.match(/^SOURCE:\s*(.+)$/m)?.[1]?.trim() ?? "Brain";

  const upsertResp = await fetch(`${url}/rest/v1/skill_index`, {
    method: "POST",
    headers: {
      ...headers,
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      thought_id: s.id,
      name,
      description,
      source,
    }),
  });

  if (upsertResp.ok) {
    inserted++;
  } else {
    const err = await upsertResp.text();
    console.error(`  Failed ${name}: ${err}`);
  }
}

console.log(`Done — inserted ${inserted} skills into skill_index`);
