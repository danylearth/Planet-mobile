/**
 * Reads Planet configuration from ~/.planet/config.json.
 *
 * Config schema:
 *   brain.mcpUrl      — open-brain-mcp Edge Function URL
 *   brain.accessKey   — MCP_ACCESS_KEY (owner scope)
 *   brain.federationUrl — federation-mcp Edge Function URL (optional)
 *   supabase.url      — Supabase project URL (for direct queries)
 *   supabase.anonKey  — Supabase anon key
 *   user.displayName  — User's display name
 *   user.handle       — User's handle
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { NexusClient, type NexusConfig } from "@planet-earth/nexus";

const CONFIG_PATH = join(homedir(), ".planet", "config.json");

export interface PlanetConfig {
  brain: {
    mcpUrl: string;
    accessKey: string;
    federationUrl?: string;
  };
  supabase?: {
    url: string;
    serviceRoleKey: string;
  };
  user: {
    displayName: string;
    handle: string;
  };
}

let _config: PlanetConfig | null = null;
let _nexus: NexusClient | null = null;

export function getConfig(): PlanetConfig {
  if (_config) return _config;

  if (!existsSync(CONFIG_PATH)) {
    throw new Error(
      `Planet config not found at ${CONFIG_PATH}. Run the setup wizard first.`,
    );
  }

  const raw = readFileSync(CONFIG_PATH, "utf-8");
  _config = JSON.parse(raw) as PlanetConfig;
  return _config;
}

export function getNexusClient(): NexusClient {
  if (_nexus) return _nexus;

  const config = getConfig();
  const nexusConfig: NexusConfig = {
    mcpUrl: config.brain.mcpUrl,
    accessKey: config.brain.accessKey,
    federationUrl: config.brain.federationUrl,
    supabaseUrl: config.supabase?.url,
    supabaseAnonKey: config.supabase?.serviceRoleKey,
  };

  _nexus = new NexusClient(nexusConfig);
  return _nexus;
}
