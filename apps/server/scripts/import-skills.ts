/**
 * import-skills.ts — Bulk-load SKILL.md files from the filesystem into Nexus
 * as thoughts with type="skill".
 *
 * Usage: cd /Users/danyl/Github/Planet-mobile && bun run apps/server/scripts/import-skills.ts
 *
 * Idempotent via upsert_thought content fingerprint — safe to re-run.
 */
import { getNexusClient } from "../lib/config.ts";
import { execSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const HOME = homedir();

const SEARCH_ROOTS = [
  join(HOME, ".claude/plugins/cache/superpowers-dev"),
  join(HOME, ".claude/plugins/marketplaces/claude-plugins-official"),
  join(HOME, ".claude/skills"),
  join(HOME, ".codex/skills"),
  join(HOME, "Downloads/Cowork-skills/skills"),
  join(HOME, "Downloads/cowork-essentials"),
  join(HOME, "Downloads/15-cowork-skills"),
  join(HOME, "Downloads/15-cowork-skills 2"),
].join(" ");

/** Parse name + description from SKILL.md YAML frontmatter */
function parseFrontmatter(
  content: string,
): { name: string; description: string } | null {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;
  const fm = match[1];

  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  const descMatch =
    fm.match(/^description:\s*"([\s\S]*?)"\s*$/m) ??
    fm.match(/^description:\s*(.+)$/m);

  const name = nameMatch?.[1]?.trim() ?? "";
  const description = (descMatch?.[1] ?? "").trim();

  return name ? { name, description } : null;
}

/** Derive a human-readable source label from the file path */
function sourceFromPath(filePath: string): string {
  if (filePath.includes("superpowers")) return "Superpowers";
  if (filePath.includes("higgsfield")) return "Higgsfield";
  if (filePath.includes("claude-plugins-official")) return "Official";
  if (filePath.includes(".codex")) return "Codex";
  if (filePath.includes("arcads")) return "Arcads";
  if (filePath.includes("Cowork") || filePath.includes("cowork")) return "Cowork";
  return "Local";
}

// 1. Find all SKILL.md files (exclude zh-CN locale variants)
let paths: string[] = [];
try {
  const raw = execSync(
    `find ${SEARCH_ROOTS} -name "SKILL.md" 2>/dev/null | grep -v "/zh-CN/"`,
    { encoding: "utf-8", timeout: 10000 },
  );
  paths = raw.trim().split("\n").filter(Boolean);
} catch (err) {
  console.error("Failed to find SKILL.md files:", err);
  process.exit(1);
}

console.log(`Found ${paths.length} SKILL.md files. Starting import...\n`);

// 2. Import each into Nexus with 500ms delay
const nexus = getNexusClient();
let imported = 0;
let skipped = 0;

for (const filePath of paths) {
  try {
    const raw = await readFile(filePath, "utf-8");
    const fm = parseFrontmatter(raw);
    if (!fm?.name) {
      skipped++;
      continue;
    }

    const source = sourceFromPath(filePath);

    // Prepend structured header for better embeddings + metadata extraction
    const content = `SKILL: ${fm.name}\nDESCRIPTION: ${fm.description}\nSOURCE: ${source}\n\n---\n${raw}`;

    await nexus.captureThought(content, "shared", "skill");
    imported++;
    console.log(`[${imported}/${paths.length}] ${fm.name} (${source})`);

    // Rate limit: 500ms between captures to avoid overwhelming OpenRouter
    await new Promise((r) => setTimeout(r, 500));
  } catch (err) {
    console.error(`  Failed: ${filePath} — ${err instanceof Error ? err.message : err}`);
    skipped++;
  }
}

console.log(`\nDone — imported ${imported} skills, skipped ${skipped}`);
