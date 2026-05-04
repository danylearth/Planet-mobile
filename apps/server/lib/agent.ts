/**
 * Thin wrapper around the Claude Agent SDK's query() function.
 *
 * Adapted from Canvas's agent.ts. Keeps the SDK import scoped so route
 * handlers have a stable surface. Yields raw SDKMessages — the chat
 * route translates them into SSE frames.
 *
 * MCP wiring:
 *   - Nexus read tools (search_brain, brain_stats, list_recent, search_federation)
 *     are always attached as additional MCP servers.
 *   - Nexus write tools (capture_thought) are attached ONLY in "create" mode.
 *   - ALL inherited tools from the user's Claude environment are available
 *     (MCP servers, skills, Bash, Read, WebSearch, etc.) EXCEPT desktop-only
 *     tools that require an interactive display.
 */
import { query, type Options, type SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import {
  NEXUS_SERVER_NAME,
  NEXUS_WRITE_SERVER_NAME,
  NEXUS_READ_TOOL_NAMES,
  NEXUS_WRITE_TOOL_NAMES,
  nexusReadToolsServer,
  nexusWriteToolsServer,
} from "./agent-tools.ts";

export type AgentMode = "brainstorm" | "create";

export interface AgentQueryOptions {
  model?: string;
  maxTurns?: number;
  resume?: string;
  systemPrompt?: string;
  mode?: AgentMode;
}

export interface RunAgentQueryParams {
  prompt: string;
  options?: AgentQueryOptions;
  abortController?: AbortController;
}

/**
 * Tools that require an interactive desktop/browser and cannot run headless
 * inside a DOT chat session. These are blocked via disallowedTools.
 */
const DISALLOWED_TOOLS: string[] = [
  // computer-use — requires interactive desktop control
  "mcp__computer-use__computer_batch",
  "mcp__computer-use__cursor_position",
  "mcp__computer-use__double_click",
  "mcp__computer-use__hold_key",
  "mcp__computer-use__key",
  "mcp__computer-use__left_click",
  "mcp__computer-use__left_click_drag",
  "mcp__computer-use__left_mouse_down",
  "mcp__computer-use__left_mouse_up",
  "mcp__computer-use__list_granted_applications",
  "mcp__computer-use__middle_click",
  "mcp__computer-use__mouse_move",
  "mcp__computer-use__open_application",
  "mcp__computer-use__read_clipboard",
  "mcp__computer-use__request_access",
  "mcp__computer-use__request_teach_access",
  "mcp__computer-use__right_click",
  "mcp__computer-use__screenshot",
  "mcp__computer-use__scroll",
  "mcp__computer-use__switch_display",
  "mcp__computer-use__teach_batch",
  "mcp__computer-use__teach_step",
  "mcp__computer-use__triple_click",
  "mcp__computer-use__type",
  "mcp__computer-use__wait",
  "mcp__computer-use__write_clipboard",
  "mcp__computer-use__zoom",
  // Claude in Chrome — requires browser extension context
  "mcp__Claude_in_Chrome__browser_batch",
  "mcp__Claude_in_Chrome__computer",
  "mcp__Claude_in_Chrome__file_upload",
  "mcp__Claude_in_Chrome__find",
  "mcp__Claude_in_Chrome__form_input",
  "mcp__Claude_in_Chrome__get_page_text",
  "mcp__Claude_in_Chrome__gif_creator",
  "mcp__Claude_in_Chrome__javascript_tool",
  "mcp__Claude_in_Chrome__list_connected_browsers",
  "mcp__Claude_in_Chrome__navigate",
  "mcp__Claude_in_Chrome__read_console_messages",
  "mcp__Claude_in_Chrome__read_network_requests",
  "mcp__Claude_in_Chrome__read_page",
  "mcp__Claude_in_Chrome__resize_window",
  "mcp__Claude_in_Chrome__select_browser",
  "mcp__Claude_in_Chrome__shortcuts_execute",
  "mcp__Claude_in_Chrome__shortcuts_list",
  "mcp__Claude_in_Chrome__switch_browser",
  "mcp__Claude_in_Chrome__tabs_close_mcp",
  "mcp__Claude_in_Chrome__tabs_context_mcp",
  "mcp__Claude_in_Chrome__tabs_create_mcp",
  "mcp__Claude_in_Chrome__upload_image",
  // Claude Preview — requires preview server context
  "mcp__Claude_Preview__preview_click",
  "mcp__Claude_Preview__preview_console_logs",
  "mcp__Claude_Preview__preview_eval",
  "mcp__Claude_Preview__preview_fill",
  "mcp__Claude_Preview__preview_inspect",
  "mcp__Claude_Preview__preview_list",
  "mcp__Claude_Preview__preview_logs",
  "mcp__Claude_Preview__preview_network",
  "mcp__Claude_Preview__preview_resize",
  "mcp__Claude_Preview__preview_screenshot",
  "mcp__Claude_Preview__preview_snapshot",
  "mcp__Claude_Preview__preview_start",
  "mcp__Claude_Preview__preview_stop",
];

const DOT_SYSTEM_PROMPT = `You are connected to the user's brain — a knowledge graph powered by Nexus (Open Brain). Use the brain tools to search, list, and capture thoughts. The brain contains the user's ideas, decisions, knowledge, contacts, projects, and skills.

## Brain tools

- **search_brain** — Semantic search across the brain. Use before answering questions about the user's life, work, or knowledge.
- **brain_stats** — Brain statistics (thought counts, top topics, people).
- **list_recent** — Recent thoughts with optional filters (type/topic/person/days).
- **search_federation** — Search across federated peer brains.
- **capture_thought** — Save a thought to the brain.
- **find_skill** — Search for skills matching a task domain. The brain has 100+ skills (slide decks, video production, social media, code patterns, design, etc.). ALWAYS search for a relevant skill before attempting specialized tasks. If found, follow the skill's instructions.
- **list_contacts** — List people with structured info (role, company, email, relationship).
- **list_projects** — List projects with structured info (description, status, URL).
- **update_contact** / **update_project** — Enrich contact or project details.`;

export async function* runAgentQuery(
  params: RunAgentQueryParams,
): AsyncGenerator<SDKMessage> {
  const mode: AgentMode = params.options?.mode ?? "create";

  // Nexus brain tools are attached as additional MCP servers on top of
  // whatever the user already has configured in their Claude environment.
  const mcpServers: NonNullable<Options["mcpServers"]> = {
    [NEXUS_SERVER_NAME]: nexusReadToolsServer,
  };

  if (mode === "create") {
    mcpServers[NEXUS_WRITE_SERVER_NAME] = nexusWriteToolsServer;
  }

  const opts: Options = {
    mcpServers,
    // Block desktop-only tools that can't work headless in a chat context.
    // Everything else (inherited MCP servers, skills, Bash, Read, WebSearch,
    // etc.) is available — DOT has the same power as Claude Code.
    disallowedTools: DISALLOWED_TOOLS,
    // Auto-approve file edits + pre-approve all brain tools so they execute
    // without prompting in headless SSE mode.
    permissionMode: "acceptEdits",
    allowedTools: [...NEXUS_READ_TOOL_NAMES, ...NEXUS_WRITE_TOOL_NAMES],
  };
  if (params.options?.model !== undefined) opts.model = params.options.model;
  if (params.options?.maxTurns !== undefined) opts.maxTurns = params.options.maxTurns;
  if (params.options?.resume !== undefined) opts.resume = params.options.resume;

  // If a skill system prompt is provided (e.g. from slash palette selection),
  // prepend it to the DOT identity — don't replace DOT's personality and tools.
  if (params.options?.systemPrompt) {
    opts.systemPrompt = `${params.options.systemPrompt}\n\n---\n\n${DOT_SYSTEM_PROMPT}`;
  } else {
    opts.systemPrompt = DOT_SYSTEM_PROMPT;
  }

  if (params.abortController !== undefined) {
    opts.abortController = params.abortController;
  }

  const handle = query({ prompt: params.prompt, options: opts });
  for await (const message of handle) {
    yield message;
  }
}
