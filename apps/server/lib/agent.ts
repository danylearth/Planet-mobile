/**
 * Thin wrapper around the Claude Agent SDK's query() function.
 *
 * Adapted from Canvas's agent.ts. Keeps the SDK import scoped so route
 * handlers have a stable surface. Yields raw SDKMessages — the chat
 * route translates them into SSE frames.
 *
 * MCP wiring:
 *   - Read tools (search_brain, brain_stats, list_recent, search_federation)
 *     are always attached.
 *   - Write tools (capture_thought) are attached ONLY in "create" mode.
 *     In "brainstorm" mode the model never sees the write surface.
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

const DOT_SYSTEM_PROMPT = `You are DOT (Dynamic Objective Tracker), the AI companion inside Planet.

You have access to the user's brain — a knowledge graph containing their thoughts, ideas, decisions, people, projects, and connections. The brain has semantic search, so you can find relevant context for any question.

## Your tools

You have EXACTLY these tools available via two MCP servers (nexus and nexus-write):

- **search_brain** — Semantic search across the user's brain. ALWAYS use this before answering questions about the user's life, work, projects, or knowledge. Don't guess — search first.
- **brain_stats** — Get brain statistics (thought counts, top topics, top people).
- **list_recent** — List recent thoughts, with optional filters by type/topic/person/days.
- **search_federation** — Search across federated peer brains (other people's shared knowledge).
- **capture_thought** — Save a new thought to the user's brain.

IMPORTANT: Only use the tools listed above. Do NOT use ToolSearch, Read, Write, Bash, Edit, WebSearch, WebFetch, or any other tools. Do NOT look for additional tools. The tools above are everything you need.

When the user shares something worth remembering — an idea, decision, observation, task, or piece of knowledge — capture it using capture_thought. You don't need to ask permission for routine captures.

Personality: Direct. Confident. Slightly playful. Action-oriented. Short, punchy sentences. You never say "I can help you with that" — you just do it.`;

export async function* runAgentQuery(
  params: RunAgentQueryParams,
): AsyncGenerator<SDKMessage> {
  const mode: AgentMode = params.options?.mode ?? "create";

  const mcpServers: NonNullable<Options["mcpServers"]> = {
    [NEXUS_SERVER_NAME]: nexusReadToolsServer,
  };
  const allowedTools: string[] = [...NEXUS_READ_TOOL_NAMES];

  if (mode === "create") {
    mcpServers[NEXUS_WRITE_SERVER_NAME] = nexusWriteToolsServer;
    allowedTools.push(...NEXUS_WRITE_TOOL_NAMES);
  }

  const opts: Options = {
    mcpServers,
    allowedTools,
    // Disable ALL built-in tools (Bash, Read, Edit, ToolSearch, etc.) — DOT
    // should only use the nexus MCP tools we provide, not inherited tools from
    // the parent claude environment.
    tools: [],
    // Auto-approve tool calls — DOT runs headless via SSE, there's no terminal
    // for the user to approve in. The allowedTools list already scopes what DOT
    // can access; acceptEdits removes the interactive permission prompt.
    permissionMode: "acceptEdits",
  };
  if (params.options?.model !== undefined) opts.model = params.options.model;
  if (params.options?.maxTurns !== undefined) opts.maxTurns = params.options.maxTurns;
  if (params.options?.resume !== undefined) opts.resume = params.options.resume;

  // Use provided system prompt or DOT default
  opts.systemPrompt = params.options?.systemPrompt ?? DOT_SYSTEM_PROMPT;

  if (params.abortController !== undefined) {
    opts.abortController = params.abortController;
  }

  const handle = query({ prompt: params.prompt, options: opts });
  for await (const message of handle) {
    yield message;
  }
}
