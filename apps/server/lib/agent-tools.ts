/**
 * In-process MCP servers exposing Nexus brain tools to the Claude Agent SDK.
 *
 * Adapted from Canvas's agent-tools.ts pattern. Instead of canvas read/write
 * tools, we expose brain search, capture, stats, and federation tools.
 *
 * These tools are attached to the agent's `mcpServers` option so Claude
 * can call them during DOT conversations.
 */
import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { getNexusClient } from "./config.ts";

export const NEXUS_SERVER_NAME = "nexus";
export const NEXUS_WRITE_SERVER_NAME = "nexus-write";

// ── Read tools (always attached) ────────────────────────────────

const searchBrainTool = tool(
  "search_brain",
  "Semantic search across the user's brain — their thoughts, ideas, decisions, knowledge, and connections. Returns matching thoughts ranked by relevance. Always use this before answering questions about the user's life, work, or knowledge.",
  {
    query: z.string().describe("What to search for"),
    limit: z.number().default(10).describe("Max results (1-50)"),
  },
  async ({ query, limit }) => {
    const nexus = getNexusClient();
    const text = await nexus.searchThoughts(query, limit);
    return { content: [{ type: "text" as const, text }] };
  },
);

const brainStatsTool = tool(
  "brain_stats",
  "Get statistics about the user's brain: total thoughts, type distribution, top topics, people mentioned, and visibility breakdown.",
  {},
  async () => {
    const nexus = getNexusClient();
    const text = await nexus.thoughtStats();
    return { content: [{ type: "text" as const, text }] };
  },
);

const listRecentTool = tool(
  "list_recent",
  "List recent thoughts from the brain with optional filters. Use to see what's new or to browse by type/topic/person.",
  {
    limit: z.number().default(20).describe("Number of thoughts to return"),
    type: z
      .string()
      .optional()
      .describe("Filter by type: idea, task, person_note, reference, decision, lesson, meeting, journal, skill"),
    topic: z.string().optional().describe("Filter by topic name"),
    person: z.string().optional().describe("Filter by person name"),
    days: z.number().optional().describe("Only show thoughts from last N days"),
  },
  async ({ limit, type, topic, person, days }) => {
    const nexus = getNexusClient();
    const text = await nexus.listThoughts({ limit, type, topic, person, days });
    return { content: [{ type: "text" as const, text }] };
  },
);

const searchFederationTool = tool(
  "search_federation",
  "Search across all federated peer brains (other people's shared knowledge). Results are tagged with the source brain. Use when the user asks about shared knowledge or what others know.",
  {
    query: z.string().describe("What to search for across all brains"),
    limit: z.number().default(10),
  },
  async ({ query, limit }) => {
    const nexus = getNexusClient();
    try {
      const text = await nexus.searchFederated(query, limit);
      return { content: [{ type: "text" as const, text }] };
    } catch (err) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Federation not configured or unavailable: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

const findSkillTool = tool(
  "find_skill",
  "Search the brain for skills matching a task domain. Returns skill instructions that can be applied to the user's request. Use when the task matches a specialized domain (video production, slide decks, design, coding patterns, social media content, etc.).",
  {
    query: z.string().describe("What kind of skill to find — describe the task"),
    limit: z.number().default(3).describe("Max skills to return"),
  },
  async ({ query, limit }) => {
    const nexus = getNexusClient();
    const text = await nexus.searchThoughts(query, limit, 0.3, "skill");
    return { content: [{ type: "text" as const, text }] };
  },
);

const listContactsTool = tool(
  "list_contacts",
  "List people from the user's contact index. Returns structured contact info: name, role, company, email, relationship type. Use when the user asks about people they know, their network, or contacts at a specific company.",
  {
    company: z.string().optional().describe("Filter by company name (partial match)"),
    relationship_type: z.string().optional().describe("Filter: colleague, friend, client, mentor, family"),
    limit: z.number().default(25).describe("Max contacts to return"),
  },
  async ({ company, relationship_type, limit }) => {
    const nexus = getNexusClient();
    const text = await nexus.listContacts({ company, relationship_type, limit });
    return { content: [{ type: "text" as const, text }] };
  },
);

const listProjectsTool = tool(
  "list_projects",
  "List projects from the user's project index. Returns structured project info: name, description, status, URL. Use when the user asks about their projects or what they're working on.",
  {
    status: z.string().optional().describe("Filter: active, completed, paused, archived"),
    limit: z.number().default(25).describe("Max projects to return"),
  },
  async ({ status, limit }) => {
    const nexus = getNexusClient();
    const text = await nexus.listProjects({ status, limit });
    return { content: [{ type: "text" as const, text }] };
  },
);

// ── Write tools (only in "create" mode) ─────────────────────────

const updateContactTool = tool(
  "update_contact",
  "Enrich a person's contact details — add their role, company, email, relationship type, or notes. Use entity_id from list_contacts output.",
  {
    entity_id: z.number().describe("Entity ID of the person"),
    role: z.string().optional().describe("Job title or role"),
    company: z.string().optional().describe("Company or organization"),
    email: z.string().optional().describe("Email address"),
    phone: z.string().optional().describe("Phone number"),
    relationship_type: z.string().optional().describe("Relationship: colleague, friend, client, mentor, family"),
    notes: z.string().optional().describe("Free-form notes about this person"),
  },
  async ({ entity_id, role, company, email, phone, relationship_type, notes }) => {
    const nexus = getNexusClient();
    const text = await nexus.updateContact(entity_id, { role, company, email, phone, relationship_type, notes });
    return { content: [{ type: "text" as const, text }] };
  },
);

const updateProjectTool = tool(
  "update_project",
  "Enrich project details — add description, status, or URL. Use entity_id from list_projects output.",
  {
    entity_id: z.number().describe("Entity ID of the project"),
    description: z.string().optional().describe("Project description"),
    status: z.string().optional().describe("Status: active, completed, paused, archived"),
    url: z.string().optional().describe("Project URL (repo, website, etc.)"),
  },
  async ({ entity_id, description, status, url }) => {
    const nexus = getNexusClient();
    const text = await nexus.updateProject(entity_id, { description, status, url });
    return { content: [{ type: "text" as const, text }] };
  },
);

const captureThoughtTool = tool(
  "capture_thought",
  "Save a new thought to the user's brain. Use when the user shares something worth remembering — an idea, decision, observation, task, or piece of knowledge. The brain auto-extracts entities and relationships in the background.",
  {
    content: z.string().describe("The thought content to capture"),
    visibility: z
      .enum(["private", "shared"])
      .default("private")
      .describe("'private' (default) or 'shared' (visible to federation peers)"),
  },
  async ({ content, visibility }) => {
    const nexus = getNexusClient();
    const text = await nexus.captureThought(content, visibility);
    return { content: [{ type: "text" as const, text }] };
  },
);

// ── Server construction ─────────────────────────────────────────

export const nexusReadToolDefs = [
  searchBrainTool,
  brainStatsTool,
  listRecentTool,
  searchFederationTool,
  findSkillTool,
  listContactsTool,
  listProjectsTool,
] as const;

export const nexusWriteToolDefs = [
  captureThoughtTool,
  updateContactTool,
  updateProjectTool,
] as const;

export const nexusReadToolsServer = createSdkMcpServer({
  name: NEXUS_SERVER_NAME,
  version: "0.0.1",
  tools: [...nexusReadToolDefs],
});

export const nexusWriteToolsServer = createSdkMcpServer({
  name: NEXUS_WRITE_SERVER_NAME,
  version: "0.0.1",
  tools: [...nexusWriteToolDefs],
});

// Pre-prefixed tool names for allowedTools (mcp__<server>__<tool>)
export const NEXUS_READ_TOOL_NAMES = nexusReadToolDefs.map(
  (t) => `mcp__${NEXUS_SERVER_NAME}__${t.name}`,
) as readonly string[];

export const NEXUS_WRITE_TOOL_NAMES = nexusWriteToolDefs.map(
  (t) => `mcp__${NEXUS_WRITE_SERVER_NAME}__${t.name}`,
) as readonly string[];
