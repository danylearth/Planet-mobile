# Canvas Agent System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every canvas node a spawnable AI agent with a skill file, route agent results to dedicated pages, and add a Tinder-style swipe selector for reviewing agent-delivered results.

**Architecture:** Each canvas node gets an `agent` field containing a system prompt, model, status, and a reference to a skill template. When the user triggers "Run" on a node, the frontend calls a new `POST /api/agent/run` endpoint that streams SSE back — the node's agent bubble tracks progress. Agent results are typed artifacts (people, locations, content, etc.) stored in the mission canvas store, routable to detail pages. A `ResultSelector` component renders results as swipeable full-screen cards (approve/reject/save).

**Tech Stack:** React 18, Next.js 14, Zustand, React Flow, Hono (Bun), Claude Agent SDK, framer-motion (swipe gestures), SSE streaming.

---

## File Structure

### New files

```
apps/web/lib/agent-store.ts                          # Per-node agent state: conversations, results, run lifecycle
apps/web/lib/agent-skill-prompts.ts                   # Skill prompt templates mapped to SkillTemplate.id
apps/web/components/canvas/AgentNodeOverlay.tsx        # Overlay on WidgetNode showing agent status + run button
apps/web/components/canvas/AgentResultsPanel.tsx       # Slide-up panel listing results for a node
apps/web/components/canvas/ResultSelector.tsx          # Tinder-style full-screen swipe selector
apps/web/components/canvas/ResultCard.tsx              # Single result card (used inside selector + panel)
apps/web/app/canvas/results/page.tsx                   # Dedicated results review page (full-screen selector)
apps/server/routes/agent-run.ts                        # POST /api/agent/run — SSE stream for node agent execution
```

### Modified files

```
apps/web/lib/mission-canvas-store.ts                  # Add agent + results fields to node data, agent actions
apps/web/lib/skill-templates.ts                        # Add skillPromptId field to SkillTemplate
apps/web/components/canvas/WidgetNode.tsx              # Show agent status indicator + run/results buttons
apps/web/components/canvas/CanvasView.tsx              # Wire up AgentResultsPanel + ResultSelector overlays
apps/web/components/canvas/MissionKickoffOverlay.tsx   # Seed agent field when creating nodes from kickoff
apps/server/index.ts                                   # Mount /api/agent routes
packages/shared/src/types/mission.ts                   # Add AgentResult type + extend CanvasNode with agent field
```

---

## Task 1: Agent Result Type + CanvasNode Agent Field

**Files:**
- Modify: `packages/shared/src/types/mission.ts`

- [ ] **Step 1: Add AgentResult and NodeAgent types to mission.ts**

Open `packages/shared/src/types/mission.ts` and add these types after the existing `CanvasEdge` interface (after line 81):

```typescript
/* ── Agent per node ───────────────────────────────────────────── */

export type AgentStatus = "idle" | "running" | "complete" | "error";

export interface AgentResult {
  id: string;
  /** What kind of result: person, location, content, media, reference, generic */
  kind: "person" | "location" | "content" | "media" | "reference" | "generic";
  title: string;
  subtitle?: string;
  /** Short description or summary */
  body: string;
  /** URL to image/media preview */
  imageUrl?: string;
  /** Structured metadata — schema varies by kind */
  meta?: Record<string, unknown>;
  /** User decision: null = unseen, true = approved, false = rejected */
  decision: boolean | null;
  /** ISO timestamp when this result was delivered */
  createdAt: string;
}

export interface NodeAgent {
  /** System prompt for this agent — combined with mission context at call time */
  systemPrompt: string;
  /** Claude model to use */
  model: string;
  /** Reference to the skill template that generated this node */
  skillTemplateId: string | null;
  /** Execution status */
  status: AgentStatus;
  /** Server-side conversation ID for resume */
  conversationId?: string;
  /** Session ID for Claude Agent SDK resume */
  sessionId?: string;
  /** Results delivered by this agent */
  results: AgentResult[];
  /** Number of unseen results */
  unseenCount: number;
}
```

- [ ] **Step 2: Extend CanvasNode with optional agent field**

In the same file, add `agent?: NodeAgent;` to the `CanvasNode` interface (after `assigneeAvatarUrl`):

```typescript
  /** Agent attached to this node — handles execution */
  agent?: NodeAgent;
```

- [ ] **Step 3: Export the new types**

Verify the barrel export in `packages/shared/src/types/index.ts` (or wherever types are re-exported) includes the new types. They should be available from `@planet-earth/shared`. If the file uses `export * from "./mission"`, no change needed.

- [ ] **Step 4: Commit**

```bash
git add packages/shared/src/types/mission.ts
git commit -m "feat(types): add NodeAgent and AgentResult types to CanvasNode"
```

---

## Task 2: Skill Prompt Templates

**Files:**
- Create: `apps/web/lib/agent-skill-prompts.ts`
- Modify: `apps/web/lib/skill-templates.ts`

- [ ] **Step 1: Create agent-skill-prompts.ts with prompt templates**

Each skill template ID maps to a system prompt that tells the agent what to do and what result format to output. Create `apps/web/lib/agent-skill-prompts.ts`:

```typescript
/**
 * System prompt templates for canvas node agents.
 *
 * Each key matches a SkillTemplate.id from skill-templates.ts.
 * The prompt is prepended to the mission context when the agent runs.
 *
 * Agents MUST output results as a fenced JSON block:
 * ```results
 * [{ "kind": "...", "title": "...", "subtitle": "...", "body": "...", "imageUrl": "...", "meta": {} }]
 * ```
 */

const RESULT_FORMAT_INSTRUCTION = `

## Output format

When you have results to deliver, output them as a fenced JSON block with the language tag "results":

\`\`\`results
[
  {
    "kind": "person|location|content|media|reference|generic",
    "title": "Short title",
    "subtitle": "Optional subtitle",
    "body": "Description or summary (1-3 sentences)",
    "imageUrl": "https://... or null",
    "meta": {}
  }
]
\`\`\`

You can output multiple result blocks as you find things. Each block appends to the node's results. Always use the most specific "kind" that fits.`;

export const SKILL_PROMPTS: Record<string, string> = {
  "research": `You are a research agent. Your job is to deeply research a topic using the user's brain (Nexus) and web search.

Search the brain first for existing knowledge, then supplement with web research. Synthesize findings into clear, actionable results.

Result kind: "reference" for each key finding.${RESULT_FORMAT_INSTRUCTION}`,

  "find-person": `You are a talent sourcing agent. Your job is to find people matching specific criteria — roles, skills, availability, location.

Search the brain for known contacts first, then search the web for potential candidates. For each person found, include their name, role/title, why they're a fit, and any contact info.

Result kind: "person" for each candidate. Include in meta: { role, company, source, contactInfo }.${RESULT_FORMAT_INSTRUCTION}`,

  "find-location": `You are a location scout agent. Your job is to find and evaluate locations matching specific criteria.

Search for locations that match the brief — consider accessibility, permits, aesthetics, logistics, and cost. Provide practical details for each option.

Result kind: "location" for each spot. Include in meta: { address, coordinates, permits, estimatedCost, pros, cons }.${RESULT_FORMAT_INSTRUCTION}`,

  "find-inspiration": `You are a creative research agent. Your job is to curate references, mood boards, and inspiration matching a creative brief.

Search the brain for saved references, then find additional inspiration online. Focus on visual style, tone, and creative direction.

Result kind: "reference" for mood/style references, "media" for specific visual assets.${RESULT_FORMAT_INSTRUCTION}`,

  "generate-content": `You are a content generation agent. Create written content, outlines, or drafts based on the brief.

Result kind: "content" for each piece of content. Include the full text in "body".${RESULT_FORMAT_INSTRUCTION}`,

  "make-thumbnail": `You are a thumbnail design agent. Generate thumbnail concepts with descriptions, color palettes, and composition notes.

Result kind: "media" for each concept. Include in meta: { dimensions, colorPalette, style, textOverlay }.${RESULT_FORMAT_INSTRUCTION}`,

  "design-poster": `You are a poster/print design agent. Create design concepts with layout descriptions, typography choices, and visual direction.

Result kind: "media" for each design concept. Include in meta: { dimensions, typography, colorScheme, printSpec }.${RESULT_FORMAT_INSTRUCTION}`,

  "write-script": `You are a script writing agent. Draft scripts, copy, or narratives based on the brief.

Output the script as a "content" result with the full text in "body". Include in meta: { format, duration, wordCount }.${RESULT_FORMAT_INSTRUCTION}`,

  "make-soundtrack": `You are a music/sound agent. Source or describe music and sound design matching the brief.

Result kind: "media" for each track/sound. Include in meta: { genre, bpm, duration, mood, source, licensingInfo }.${RESULT_FORMAT_INSTRUCTION}`,

  "plan-shoot": `You are a production planning agent. Organize crew, gear, schedule, and logistics for a shoot.

Result kind: "content" for the shoot plan. Include in meta: { crewSize, duration, gearList, schedule, locations, estimatedBudget }.${RESULT_FORMAT_INSTRUCTION}`,

  "edit-video": `You are a video editing agent. Create edit plans, assembly orders, and post-production workflows.

Result kind: "content" for the edit plan. Include in meta: { editStyle, duration, deliverables, colorGrade, soundDesign }.${RESULT_FORMAT_INSTRUCTION}`,

  "build-deck": `You are a presentation agent. Create slide deck outlines with content, talking points, and visual direction per slide.

Result kind: "content" for the deck outline. Structure the body as a slide-by-slide breakdown. Include in meta: { slideCount, template, audience }.${RESULT_FORMAT_INSTRUCTION}`,

  "schedule-task": `You are a scheduling agent. Break down tasks, estimate timelines, and create actionable schedules.

Result kind: "content" for the schedule. Include in meta: { totalDuration, milestones, dependencies, priority }.${RESULT_FORMAT_INSTRUCTION}`,
};

/** Get the system prompt for a skill template ID. Returns a generic prompt if no specific one exists. */
export function getSkillPrompt(templateId: string | null): string {
  if (!templateId) {
    return `You are a task execution agent. Complete the assigned task and deliver structured results.${RESULT_FORMAT_INSTRUCTION}`;
  }
  return SKILL_PROMPTS[templateId] ?? `You are a task execution agent. Complete the assigned task and deliver structured results.${RESULT_FORMAT_INSTRUCTION}`;
}

/** The instruction block that tells agents how to format results — exported for use in compound prompts */
export { RESULT_FORMAT_INSTRUCTION };
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/lib/agent-skill-prompts.ts
git commit -m "feat: add skill prompt templates for canvas node agents"
```

---

## Task 3: Agent Store

**Files:**
- Create: `apps/web/lib/agent-store.ts`

This store manages per-node agent execution state that doesn't belong in the canvas store (streaming text, active abort controllers, result parsing).

- [ ] **Step 1: Create the agent store**

Create `apps/web/lib/agent-store.ts`:

```typescript
import { create } from "zustand";
import type { AgentResult } from "@planet-earth/shared";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Types ─────────────────────────────────────────────────────── */

export interface AgentRun {
  nodeId: string;
  /** Streaming text from the agent (for live display) */
  streamText: string;
  /** Whether this agent is currently streaming */
  streaming: boolean;
  /** AbortController for cancelling */
  abortController: AbortController | null;
}

export interface AgentStoreState {
  /** Active runs keyed by node ID */
  runs: Record<string, AgentRun>;

  /** Start a run — creates the SSE connection and streams results */
  startRun: (params: {
    nodeId: string;
    systemPrompt: string;
    taskPrompt: string;
    model: string;
    missionContext: string;
    conversationId?: string;
    sessionId?: string;
    onResult: (results: AgentResult[]) => void;
    onStatusChange: (status: "running" | "complete" | "error") => void;
    onConversation: (convId: string, sessId: string) => void;
  }) => void;

  /** Cancel a running agent */
  cancelRun: (nodeId: string) => void;

  /** Clear a completed/errored run from state */
  clearRun: (nodeId: string) => void;
}

/* ── Result parser ────────────────────────────────────────────── */

function parseResults(text: string): AgentResult[] {
  const results: AgentResult[] = [];
  const regex = /```results\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        results.push({
          id: `result-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          kind: item.kind ?? "generic",
          title: item.title ?? "Untitled",
          subtitle: item.subtitle,
          body: item.body ?? "",
          imageUrl: item.imageUrl,
          meta: item.meta,
          decision: null,
          createdAt: new Date().toISOString(),
        });
      }
    } catch {
      // Skip malformed result blocks
    }
  }

  return results;
}

/* ── Store ─────────────────────────────────────────────────────── */

export const useAgentStore = create<AgentStoreState>((set, get) => ({
  runs: {},

  startRun: async ({
    nodeId,
    systemPrompt,
    taskPrompt,
    model,
    missionContext,
    conversationId,
    sessionId,
    onResult,
    onStatusChange,
    onConversation,
  }) => {
    // Cancel any existing run for this node
    const existing = get().runs[nodeId];
    if (existing?.abortController) {
      existing.abortController.abort();
    }

    const controller = new AbortController();

    // Create run entry
    set((s) => ({
      runs: {
        ...s.runs,
        [nodeId]: {
          nodeId,
          streamText: "",
          streaming: true,
          abortController: controller,
        },
      },
    }));

    onStatusChange("running");

    // Build compound system prompt: skill prompt + mission context
    const fullSystemPrompt = missionContext
      ? `${systemPrompt}\n\n---\n\n## Mission Context\n\n${missionContext}`
      : systemPrompt;

    try {
      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: taskPrompt,
          model,
          maxTurns: 15,
          mode: "create",
          resume: sessionId,
          conversationId,
          systemPrompt: fullSystemPrompt,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        onStatusChange("error");
        set((s) => ({
          runs: {
            ...s.runs,
            [nodeId]: { ...s.runs[nodeId], streaming: false, abortController: null },
          },
        }));
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) {
        onStatusChange("error");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";
      let lastParsedLength = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;

          try {
            const event = JSON.parse(payload);
            switch (event.type) {
              case "init":
                if (event.conversationId && event.session_id) {
                  onConversation(event.conversationId, event.session_id);
                }
                break;
              case "text":
                if (event.text) {
                  fullText += event.text;
                  set((s) => ({
                    runs: {
                      ...s.runs,
                      [nodeId]: { ...s.runs[nodeId], streamText: fullText },
                    },
                  }));

                  // Check for new result blocks as text streams in
                  if (fullText.length > lastParsedLength && fullText.includes("```results")) {
                    const newResults = parseResults(fullText.slice(lastParsedLength));
                    if (newResults.length > 0) {
                      onResult(newResults);
                      lastParsedLength = fullText.length;
                    }
                  }
                }
                break;
            }
          } catch {
            // Skip malformed events
          }
        }
      }

      // Final parse for any results we missed during streaming
      const finalResults = parseResults(fullText);
      if (finalResults.length > 0) {
        onResult(finalResults);
      }

      onStatusChange("complete");
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        onStatusChange("error");
      }
    } finally {
      set((s) => ({
        runs: {
          ...s.runs,
          [nodeId]: s.runs[nodeId]
            ? { ...s.runs[nodeId], streaming: false, abortController: null }
            : s.runs[nodeId],
        },
      }));
    }
  },

  cancelRun: (nodeId) => {
    const run = get().runs[nodeId];
    if (run?.abortController) {
      run.abortController.abort();
    }
    set((s) => ({
      runs: {
        ...s.runs,
        [nodeId]: s.runs[nodeId]
          ? { ...s.runs[nodeId], streaming: false, abortController: null }
          : s.runs[nodeId],
      },
    }));
  },

  clearRun: (nodeId) => {
    set((s) => {
      const { [nodeId]: _, ...rest } = s.runs;
      return { runs: rest };
    });
  },
}));
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/lib/agent-store.ts
git commit -m "feat: add agent execution store with SSE streaming and result parsing"
```

---

## Task 4: Extend Mission Canvas Store with Agent + Results

**Files:**
- Modify: `apps/web/lib/mission-canvas-store.ts`

- [ ] **Step 1: Add agent-related imports**

At the top of `mission-canvas-store.ts`, add the import (after the existing type imports on line 4-8):

```typescript
import type { AgentResult, NodeAgent, AgentStatus as SharedAgentStatus } from "@planet-earth/shared";
```

- [ ] **Step 2: Add new actions to the MissionCanvasState interface**

After the existing `updateNodeData` action (line 94), add:

```typescript
  /** Initialize agent on a node */
  initNodeAgent: (nodeId: string, agent: NodeAgent) => void;
  /** Update agent status on a node */
  setNodeAgentStatus: (nodeId: string, status: SharedAgentStatus) => void;
  /** Store conversation IDs on a node's agent */
  setNodeAgentConversation: (nodeId: string, convId: string, sessId: string) => void;
  /** Append results to a node's agent */
  addNodeAgentResults: (nodeId: string, results: AgentResult[]) => void;
  /** Set decision on a single result */
  setResultDecision: (nodeId: string, resultId: string, decision: boolean) => void;
  /** Get all results across all nodes (for the global selector view) */
  getAllResults: () => { nodeId: string; nodeTitle: string; result: AgentResult }[];
```

- [ ] **Step 3: Implement the new actions in the store body**

After the existing `updateNodeData` implementation (after line 241), add:

```typescript
  initNodeAgent: (nodeId, agent) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, agent } } : n,
      ),
    }));
  },

  setNodeAgentStatus: (nodeId, status) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        return {
          ...n,
          data: {
            ...n.data,
            agent: { ...n.data.agent, status },
          },
        };
      }),
    }));
  },

  setNodeAgentConversation: (nodeId, convId, sessId) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        return {
          ...n,
          data: {
            ...n.data,
            agent: { ...n.data.agent, conversationId: convId, sessionId: sessId },
          },
        };
      }),
    }));
  },

  addNodeAgentResults: (nodeId, results) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        const existing = (n.data.agent as NodeAgent).results ?? [];
        return {
          ...n,
          data: {
            ...n.data,
            agent: {
              ...n.data.agent,
              results: [...existing, ...results],
              unseenCount: ((n.data.agent as NodeAgent).unseenCount ?? 0) + results.length,
            },
          },
        };
      }),
    }));
  },

  setResultDecision: (nodeId, resultId, decision) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        const agent = n.data.agent as NodeAgent;
        return {
          ...n,
          data: {
            ...n.data,
            agent: {
              ...agent,
              results: agent.results.map((r) =>
                r.id === resultId ? { ...r, decision } : r,
              ),
              unseenCount: Math.max(0, agent.unseenCount - 1),
            },
          },
        };
      }),
    }));
  },

  getAllResults: () => {
    const { nodes } = get();
    const all: { nodeId: string; nodeTitle: string; result: AgentResult }[] = [];
    for (const node of nodes) {
      const agent = node.data.agent as NodeAgent | undefined;
      if (!agent?.results) continue;
      for (const result of agent.results) {
        all.push({
          nodeId: node.id,
          nodeTitle: (node.data.title as string) ?? "Untitled",
          result,
        });
      }
    }
    return all;
  },
```

- [ ] **Step 4: Update canvasNodeToRF to pass through agent data**

In the `canvasNodeToRF` function (around line 140-161), add `agent` to the data mapping:

```typescript
      agent: n.agent,
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/mission-canvas-store.ts
git commit -m "feat(store): add node agent lifecycle + result management actions"
```

---

## Task 5: Agent-Aware WidgetNode

**Files:**
- Modify: `apps/web/components/canvas/WidgetNode.tsx`

- [ ] **Step 1: Extend WidgetNodeData with agent fields**

Update the `WidgetNodeData` interface at the top of the file:

```typescript
import type { NodeAgent } from "@planet-earth/shared";

export interface WidgetNodeData {
  prefix?: string;
  title: string;
  badgeCount?: number;
  href?: string;
  onAddNext?: (sourceId: string) => void;
  onRunAgent?: (nodeId: string) => void;
  onViewResults?: (nodeId: string) => void;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  agent?: NodeAgent;
  [key: string]: unknown;
}
```

- [ ] **Step 2: Update the WidgetNode render to show agent status**

Replace the component body with agent-awareness. The key additions:
- Status dot (top-left) showing idle/running/complete/error
- Results badge (top-right) replacing generic badgeCount when agent has results
- Run button (bottom) and Results button (appears when results exist)

```typescript
export function WidgetNode({ id, data, selected }: NodeProps & { data: WidgetNodeData }) {
  const agent = data.agent as NodeAgent | undefined;
  const hasResults = agent && agent.results && agent.results.length > 0;
  const unseenCount = agent?.unseenCount ?? 0;

  const statusColor =
    agent?.status === "running" ? "bg-amber-400 animate-pulse"
    : agent?.status === "complete" ? "bg-emerald-400"
    : agent?.status === "error" ? "bg-red-400"
    : "bg-white/20";

  const body = (
    <div className="relative w-[210px] h-[200px] rounded-[28px] border border-white/10 bg-white/[0.03] backdrop-blur-md p-5 flex flex-col justify-end overflow-hidden hover:border-white/25 hover:bg-white/[0.05] transition-colors">
      {/* Agent status dot */}
      {agent && (
        <div className={`absolute top-3.5 left-3.5 w-2.5 h-2.5 rounded-full ${statusColor}`} />
      )}

      {/* Results badge — shows unseen count or total */}
      {hasResults && (
        <div className={`absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
          unseenCount > 0 ? "bg-white text-black" : "bg-white/20 text-white/60"
        }`}>
          {unseenCount > 0 ? unseenCount : agent!.results.length}
        </div>
      )}

      {/* Fallback: non-agent badge */}
      {!hasResults && data.badgeCount !== undefined && (
        <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white text-black text-xs font-semibold flex items-center justify-center">
          {data.badgeCount}
        </div>
      )}

      {data.prefix && (
        <p className="text-white/50 text-sm font-light leading-tight">{data.prefix}</p>
      )}
      <h3 className="text-white text-2xl font-semibold leading-tight mt-1">
        {data.title}
      </h3>

      {/* Agent action buttons */}
      {agent && (
        <div className="flex gap-1.5 mt-2">
          {agent.status === "idle" && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); data.onRunAgent?.(id); }}
              className="nodrag px-2.5 py-1 rounded-full bg-white/10 text-white/60 text-[10px] font-medium hover:bg-white/20 hover:text-white transition-colors"
            >
              Run ▸
            </button>
          )}
          {agent.status === "running" && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-medium">
              Running...
            </span>
          )}
          {hasResults && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); data.onViewResults?.(id); }}
              className="nodrag px-2.5 py-1 rounded-full bg-white/10 text-white/60 text-[10px] font-medium hover:bg-white/20 hover:text-white transition-colors"
            >
              Results
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/30 rounded-[28px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      {data.href ? <Link href={data.href}>{body}</Link> : body}
      {data.onAddNext && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            data.onAddNext?.(id);
          }}
          title="Add next step"
          className="nodrag absolute top-1/2 -translate-y-1/2 -right-12 w-9 h-9 rounded-full bg-white/10 backdrop-blur border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/20 transition-opacity"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}
      <NodeAssignee data={data} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/canvas/WidgetNode.tsx
git commit -m "feat(widget): show agent status, results badge, and run/results buttons"
```

---

## Task 6: Result Card Component

**Files:**
- Create: `apps/web/components/canvas/ResultCard.tsx`

- [ ] **Step 1: Create the ResultCard component**

This is the visual card used in both the results panel and the Tinder selector. Create `apps/web/components/canvas/ResultCard.tsx`:

```typescript
"use client";

import Image from "next/image";
import type { AgentResult } from "@planet-earth/shared";

const KIND_COLORS: Record<AgentResult["kind"], string> = {
  person: "#e99a4e",
  location: "#5faadf",
  content: "#a78bfa",
  media: "#ec4899",
  reference: "#3eb293",
  generic: "#9ca3af",
};

const KIND_ICONS: Record<AgentResult["kind"], string> = {
  person: "👤",
  location: "📍",
  content: "📄",
  media: "🎬",
  reference: "🔗",
  generic: "✦",
};

interface ResultCardProps {
  result: AgentResult;
  /** Full-screen mode for Tinder selector */
  fullScreen?: boolean;
  /** Source node title */
  sourceNode?: string;
  onApprove?: () => void;
  onReject?: () => void;
}

export function ResultCard({ result, fullScreen, sourceNode, onApprove, onReject }: ResultCardProps) {
  const color = KIND_COLORS[result.kind];

  if (fullScreen) {
    return (
      <div className="w-full h-full flex flex-col bg-[#0a0a12] rounded-3xl overflow-hidden border border-white/[0.08]">
        {/* Image / hero area */}
        <div
          className="relative flex-shrink-0 h-[45%] flex items-center justify-center"
          style={{
            background: result.imageUrl
              ? undefined
              : `linear-gradient(135deg, ${color}30, ${color}10)`,
          }}
        >
          {result.imageUrl ? (
            <Image
              src={result.imageUrl}
              alt={result.title}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="text-7xl">{KIND_ICONS[result.kind]}</span>
          )}

          {/* Kind badge */}
          <div
            className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider"
            style={{ backgroundColor: `${color}30`, color }}
          >
            {result.kind}
          </div>

          {/* Source node */}
          {sourceNode && (
            <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/40 backdrop-blur text-white/60 text-[11px]">
              {sourceNode}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-6 flex flex-col">
          <h2 className="text-white text-2xl font-bold">{result.title}</h2>
          {result.subtitle && (
            <p className="text-white/50 text-sm mt-1">{result.subtitle}</p>
          )}
          <p className="text-white/70 text-[15px] leading-relaxed mt-4 flex-1 overflow-y-auto">
            {result.body}
          </p>

          {/* Meta pills */}
          {result.meta && Object.keys(result.meta).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {Object.entries(result.meta).slice(0, 6).map(([key, val]) => (
                <span
                  key={key}
                  className="px-2.5 py-1 rounded-full bg-white/[0.06] text-white/40 text-[11px]"
                >
                  {key}: {typeof val === "string" ? val : JSON.stringify(val)}
                </span>
              ))}
            </div>
          )}

          {/* Decision buttons */}
          {onApprove && onReject && (
            <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={onReject}
                className="w-14 h-14 rounded-full border-2 border-red-500/40 text-red-400 flex items-center justify-center hover:bg-red-500/10 transition-colors"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onApprove}
                className="w-14 h-14 rounded-full border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/10 transition-colors"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="4 12 10 18 20 6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Compact card mode (for panel list)
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.06] transition-colors">
      {/* Thumbnail */}
      <div
        className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center"
        style={{ background: `linear-gradient(135deg, ${color}30, ${color}10)` }}
      >
        {result.imageUrl ? (
          <Image
            src={result.imageUrl}
            alt={result.title}
            width={48}
            height={48}
            className="rounded-lg object-cover"
            unoptimized
          />
        ) : (
          <span className="text-xl">{KIND_ICONS[result.kind]}</span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-white/85 text-[13px] font-medium truncate">{result.title}</p>
          {result.decision === true && <span className="text-emerald-400 text-[10px]">✓</span>}
          {result.decision === false && <span className="text-red-400 text-[10px]">✕</span>}
        </div>
        {result.subtitle && (
          <p className="text-white/40 text-[11px] truncate">{result.subtitle}</p>
        )}
        <p className="text-white/50 text-[11px] leading-snug mt-1 line-clamp-2">{result.body}</p>
      </div>

      <span
        className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/components/canvas/ResultCard.tsx
git commit -m "feat: add ResultCard component for compact and full-screen result display"
```

---

## Task 7: Tinder-Style Result Selector

**Files:**
- Create: `apps/web/components/canvas/ResultSelector.tsx`

- [ ] **Step 1: Create the ResultSelector component**

This is the full-screen swipeable card stack. Uses framer-motion for drag-to-swipe. Create `apps/web/components/canvas/ResultSelector.tsx`:

```typescript
"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import type { AgentResult } from "@planet-earth/shared";
import { ResultCard } from "./ResultCard";

interface ResultItem {
  nodeId: string;
  nodeTitle: string;
  result: AgentResult;
}

interface ResultSelectorProps {
  /** All results to review */
  items: ResultItem[];
  /** Called when user approves a result */
  onDecision: (nodeId: string, resultId: string, decision: boolean) => void;
  /** Called when closing the selector */
  onClose: () => void;
  /** Start from a specific result index */
  startIndex?: number;
  /** Filter to only show undecided results */
  undecidedOnly?: boolean;
}

const SWIPE_THRESHOLD = 120;

export function ResultSelector({
  items,
  onDecision,
  onClose,
  startIndex = 0,
  undecidedOnly = true,
}: ResultSelectorProps) {
  const filteredItems = useMemo(
    () => (undecidedOnly ? items.filter((i) => i.result.decision === null) : items),
    [items, undecidedOnly],
  );

  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);

  const currentItem = filteredItems[currentIndex];
  const remaining = filteredItems.length - currentIndex;
  const total = filteredItems.length;

  const handleDecision = useCallback(
    (decision: boolean) => {
      if (!currentItem) return;
      setExitDirection(decision ? "right" : "left");
      onDecision(currentItem.nodeId, currentItem.result.id, decision);

      // Move to next card after animation
      setTimeout(() => {
        setExitDirection(null);
        setCurrentIndex((i) => {
          const next = i + 1;
          if (next >= filteredItems.length) {
            // All done
            onClose();
            return i;
          }
          return next;
        });
      }, 250);
    },
    [currentItem, onDecision, filteredItems.length, onClose],
  );

  const handleDragEnd = useCallback(
    (_: never, info: PanInfo) => {
      if (info.offset.x > SWIPE_THRESHOLD) {
        handleDecision(true); // Swipe right = approve
      } else if (info.offset.x < -SWIPE_THRESHOLD) {
        handleDecision(false); // Swipe left = reject
      }
    },
    [handleDecision],
  );

  if (filteredItems.length === 0) {
    return (
      <div className="fixed inset-0 z-[80] bg-[#08080d]/95 backdrop-blur-xl flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/40 text-lg">No results to review</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 px-6 py-2 rounded-full bg-white/10 text-white/60 text-sm hover:bg-white/20 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] bg-[#08080d]/95 backdrop-blur-xl flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="text-center">
          <p className="text-white/60 text-[13px] font-medium">
            {remaining} of {total} remaining
          </p>
          <div className="flex gap-1 mt-1.5 justify-center">
            {filteredItems.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  i < currentIndex ? "bg-emerald-400/60" : i === currentIndex ? "bg-white" : "bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </header>

      {/* Card stack */}
      <div className="flex-1 flex items-center justify-center px-6 pb-8">
        <div className="relative w-full max-w-md h-full max-h-[680px]">
          <AnimatePresence mode="popLayout">
            {currentItem && (
              <motion.div
                key={currentItem.result.id}
                className="absolute inset-0"
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{
                  x: exitDirection === "right" ? 300 : exitDirection === "left" ? -300 : 0,
                  opacity: 0,
                  scale: 0.9,
                  rotate: exitDirection === "right" ? 15 : exitDirection === "left" ? -15 : 0,
                }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.8}
                onDragEnd={handleDragEnd}
                style={{ touchAction: "none" }}
              >
                {/* Swipe indicator overlays */}
                <motion.div
                  className="absolute inset-0 rounded-3xl border-2 border-emerald-400 bg-emerald-400/5 z-10 pointer-events-none flex items-center justify-center"
                  style={{ opacity: 0 }}
                  whileDrag={(_, info) => undefined}
                >
                  <span className="text-emerald-400 text-2xl font-bold">SAVE</span>
                </motion.div>

                <ResultCard
                  result={currentItem.result}
                  fullScreen
                  sourceNode={currentItem.nodeTitle}
                  onApprove={() => handleDecision(true)}
                  onReject={() => handleDecision(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Keyboard hint */}
          <div className="absolute -bottom-8 left-0 right-0 text-center">
            <p className="text-white/20 text-[11px]">
              Swipe or use ← → arrow keys
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add keyboard navigation support**

Add a `useEffect` inside the component (after the `handleDecision` callback) to support arrow key navigation:

```typescript
  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleDecision(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleDecision(false);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDecision, onClose]);
```

Add the `useEffect` import at the top if not already present.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/canvas/ResultSelector.tsx
git commit -m "feat: add Tinder-style ResultSelector with swipe + keyboard navigation"
```

---

## Task 8: Agent Results Panel

**Files:**
- Create: `apps/web/components/canvas/AgentResultsPanel.tsx`

This is the slide-up panel that shows all results for a specific node when the user clicks "Results" on a widget.

- [ ] **Step 1: Create the AgentResultsPanel component**

Create `apps/web/components/canvas/AgentResultsPanel.tsx`:

```typescript
"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AgentResult, NodeAgent } from "@planet-earth/shared";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { ResultCard } from "./ResultCard";

interface AgentResultsPanelProps {
  nodeId: string;
  onClose: () => void;
  onOpenSelector: (nodeId: string) => void;
}

export function AgentResultsPanel({ nodeId, onClose, onOpenSelector }: AgentResultsPanelProps) {
  const node = useMissionCanvasStore((s) => s.nodes.find((n) => n.id === nodeId));
  const setResultDecision = useMissionCanvasStore((s) => s.setResultDecision);
  const [filter, setFilter] = useState<"all" | "approved" | "rejected" | "unseen">("all");

  const agent = node?.data.agent as NodeAgent | undefined;
  const results = agent?.results ?? [];

  const filtered = results.filter((r) => {
    switch (filter) {
      case "approved": return r.decision === true;
      case "rejected": return r.decision === false;
      case "unseen": return r.decision === null;
      default: return true;
    }
  });

  const unseenCount = results.filter((r) => r.decision === null).length;
  const approvedCount = results.filter((r) => r.decision === true).length;

  const handleDecision = useCallback(
    (resultId: string, decision: boolean) => {
      setResultDecision(nodeId, resultId, decision);
    },
    [nodeId, setResultDecision],
  );

  if (!node) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-[75] max-h-[70vh] bg-[#12121a]/98 backdrop-blur-2xl border-t border-white/[0.08] rounded-t-3xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <div>
            <h3 className="text-white text-lg font-semibold">
              {(node.data.title as string) ?? "Results"}
            </h3>
            <p className="text-white/40 text-[12px] mt-0.5">
              {results.length} result{results.length !== 1 ? "s" : ""} · {approvedCount} approved · {unseenCount} to review
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unseenCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenSelector(nodeId)}
                className="px-4 py-2 rounded-full bg-white text-black text-[12px] font-semibold hover:bg-white/90 transition-colors"
              >
                Review ({unseenCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 px-6 py-2.5 border-b border-white/[0.04]">
          {(["all", "unseen", "approved", "rejected"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                filter === f
                  ? "bg-white/10 text-white"
                  : "text-white/30 hover:text-white/50"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-white/20 text-sm text-center py-8">No results match this filter.</p>
          ) : (
            filtered.map((result) => (
              <div key={result.id} className="flex items-center gap-2">
                <div className="flex-1">
                  <ResultCard result={result} />
                </div>
                {result.decision === null && (
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDecision(result.id, true)}
                      className="w-8 h-8 rounded-full border border-emerald-500/30 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/10 transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="4 12 10 18 20 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(result.id, false)}
                      className="w-8 h-8 rounded-full border border-red-500/30 text-red-400 flex items-center justify-center hover:bg-red-500/10 transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/components/canvas/AgentResultsPanel.tsx
git commit -m "feat: add AgentResultsPanel slide-up panel with filter tabs"
```

---

## Task 9: Wire Agents into CanvasView

**Files:**
- Modify: `apps/web/components/canvas/CanvasView.tsx`

This is where we connect everything: inject `onRunAgent` / `onViewResults` callbacks into nodes, manage the results panel and selector overlays, and handle agent execution.

- [ ] **Step 1: Add imports and state**

Add these imports at the top of `CanvasView.tsx`:

```typescript
import { useState } from "react";
import type { NodeAgent } from "@planet-earth/shared";
import { useAgentStore } from "@/lib/agent-store";
import { getSkillPrompt } from "@/lib/agent-skill-prompts";
import { AgentResultsPanel } from "./AgentResultsPanel";
import { ResultSelector } from "./ResultSelector";
```

- [ ] **Step 2: Add agent state and handlers inside CanvasViewInner**

Inside `CanvasViewInner`, after the existing `pushCanvas` destructure and before the `useReactFlow()` call, add:

```typescript
  const {
    initNodeAgent,
    setNodeAgentStatus,
    setNodeAgentConversation,
    addNodeAgentResults,
    setResultDecision,
    getAllResults,
    missionObjective,
  } = useMissionCanvasStore();

  const startRun = useAgentStore((s) => s.startRun);
  const cancelRun = useAgentStore((s) => s.cancelRun);

  // Panel/selector state
  const [resultsPanelNodeId, setResultsPanelNodeId] = useState<string | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorNodeId, setSelectorNodeId] = useState<string | null>(null);

  // Run agent for a node
  const handleRunAgent = useCallback((nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const agent = node.data.agent as NodeAgent | undefined;
    if (!agent) return;

    startRun({
      nodeId,
      systemPrompt: agent.systemPrompt,
      taskPrompt: `Execute this task: ${(node.data.title as string) ?? "Untitled"}${node.data.description ? `. Details: ${node.data.description}` : ""}`,
      model: agent.model,
      missionContext: missionObjective,
      conversationId: agent.conversationId,
      sessionId: agent.sessionId,
      onResult: (results) => addNodeAgentResults(nodeId, results),
      onStatusChange: (status) => setNodeAgentStatus(nodeId, status),
      onConversation: (convId, sessId) => setNodeAgentConversation(nodeId, convId, sessId),
    });
  }, [nodes, startRun, addNodeAgentResults, setNodeAgentStatus, setNodeAgentConversation, missionObjective]);

  // View results for a node
  const handleViewResults = useCallback((nodeId: string) => {
    setResultsPanelNodeId(nodeId);
  }, []);

  // Open selector for a specific node or all nodes
  const handleOpenSelector = useCallback((nodeId?: string) => {
    setSelectorNodeId(nodeId ?? null);
    setSelectorOpen(true);
  }, []);
```

- [ ] **Step 3: Inject callbacks into nodes**

After the `handleViewResults` callback, add a `useMemo` that injects callbacks into node data:

```typescript
  // Inject agent callbacks into node data so WidgetNode can call them
  const nodesWithCallbacks = useMemo(() =>
    nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        onRunAgent: handleRunAgent,
        onViewResults: handleViewResults,
      },
    })),
    [nodes, handleRunAgent, handleViewResults],
  );
```

Add `import { useMemo } from "react"` to the imports.

- [ ] **Step 4: Update ReactFlow to use nodesWithCallbacks**

Change the `<ReactFlow nodes={nodes} ...>` to:

```typescript
        <ReactFlow
          nodes={nodesWithCallbacks}
          ...
```

- [ ] **Step 5: Render overlays after the toolbar**

After `<CanvasChatDock />` (line 165), add:

```typescript
      {/* Agent results panel */}
      {resultsPanelNodeId && (
        <AgentResultsPanel
          nodeId={resultsPanelNodeId}
          onClose={() => setResultsPanelNodeId(null)}
          onOpenSelector={(id) => {
            setResultsPanelNodeId(null);
            handleOpenSelector(id);
          }}
        />
      )}

      {/* Tinder-style result selector */}
      {selectorOpen && (
        <ResultSelector
          items={
            selectorNodeId
              ? nodes
                  .filter((n) => n.id === selectorNodeId && n.data.agent)
                  .flatMap((n) =>
                    ((n.data.agent as NodeAgent).results ?? []).map((r) => ({
                      nodeId: n.id,
                      nodeTitle: (n.data.title as string) ?? "Untitled",
                      result: r,
                    })),
                  )
              : getAllResults()
          }
          onDecision={setResultDecision}
          onClose={() => {
            setSelectorOpen(false);
            setSelectorNodeId(null);
          }}
        />
      )}
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/components/canvas/CanvasView.tsx
git commit -m "feat(canvas): wire agent execution, results panel, and selector into CanvasView"
```

---

## Task 10: Seed Agents During Mission Kickoff

**Files:**
- Modify: `apps/web/components/canvas/MissionKickoffOverlay.tsx`

When the kickoff overlay creates nodes from the AI plan, each node should be initialized with an agent.

- [ ] **Step 1: Import agent-related dependencies**

Add to the imports at the top:

```typescript
import { getSkillPrompt } from "@/lib/agent-skill-prompts";
import type { NodeAgent } from "@planet-earth/shared";
```

- [ ] **Step 2: Get initNodeAgent from the store**

In the component body, add to the store destructure:

```typescript
  const initNodeAgent = useMissionCanvasStore((s) => s.initNodeAgent);
```

- [ ] **Step 3: Initialize agents after creating nodes in startMission**

Inside the `startMission` callback, after the `moves.forEach` loop that creates nodes (around line 296-308), add agent initialization:

```typescript
    // Initialize agents on each node
    moves.forEach((move, i) => {
      const nodeId = nodeIds[i];
      const agent: NodeAgent = {
        systemPrompt: getSkillPrompt(move.template),
        model: "claude-sonnet-4-5",
        skillTemplateId: move.template,
        status: "idle",
        results: [],
        unseenCount: 0,
      };
      initNodeAgent(nodeId, agent);
    });
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/components/canvas/MissionKickoffOverlay.tsx
git commit -m "feat(kickoff): seed node agents with skill prompts during mission creation"
```

---

## Task 11: Results Review Page (Route)

**Files:**
- Create: `apps/web/app/canvas/results/page.tsx`

This is a dedicated full-page route for reviewing results across all mission nodes. Accessed via a "Review All Results" button or direct URL.

- [ ] **Step 1: Create the results page**

Create `apps/web/app/canvas/results/page.tsx`:

```typescript
"use client";

import { useRouter } from "next/navigation";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { ResultSelector } from "@/components/canvas/ResultSelector";

export default function ResultsReviewPage() {
  const router = useRouter();
  const getAllResults = useMissionCanvasStore((s) => s.getAllResults);
  const setResultDecision = useMissionCanvasStore((s) => s.setResultDecision);

  const allResults = getAllResults();

  return (
    <div className="h-screen w-screen bg-[#08080d]">
      <ResultSelector
        items={allResults}
        onDecision={setResultDecision}
        onClose={() => router.push("/canvas")}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/app/canvas/results/page.tsx
git commit -m "feat: add /canvas/results page for full-screen result review"
```

---

## Task 12: Toolbar "Run All" Button + Results Navigation

**Files:**
- Modify: `apps/web/components/canvas/CanvasToolbar.tsx`

Add a "Run All" button and a "Review Results" button to the toolbar area so users can batch-execute all idle agents and navigate to the results selector.

- [ ] **Step 1: Read the current CanvasToolbar.tsx**

Read the full file to find the exact insertion points.

- [ ] **Step 2: Add imports and state access**

At the top of `CanvasToolbar.tsx`, add:

```typescript
import { useRouter } from "next/navigation";
import type { NodeAgent } from "@planet-earth/shared";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
```

- [ ] **Step 3: Add "Run All" and "Review" buttons**

Inside the component, after the existing `+` button and before the closing `</div>`, add:

```typescript
        {/* Run All + Review buttons */}
        <div className="flex gap-2 ml-3">
          {/* Run All idle agents */}
          <button
            type="button"
            onClick={() => {
              const { nodes } = useMissionCanvasStore.getState();
              nodes.forEach((n) => {
                const agent = n.data.agent as NodeAgent | undefined;
                if (agent?.status === "idle" && n.data.onRunAgent) {
                  (n.data.onRunAgent as (id: string) => void)(n.id);
                }
              });
            }}
            className="h-10 px-4 rounded-full bg-white/[0.08] border border-white/[0.08] text-white/60 text-[12px] font-medium hover:bg-white/[0.12] hover:text-white transition-colors flex items-center gap-2"
            title="Run all idle agents"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="6,4 20,12 6,20" />
            </svg>
            Run All
          </button>

          {/* Review all results */}
          <button
            type="button"
            onClick={() => {
              const router = window.location;
              router.href = "/canvas/results";
            }}
            className="h-10 px-4 rounded-full bg-white/[0.08] border border-white/[0.08] text-white/60 text-[12px] font-medium hover:bg-white/[0.12] hover:text-white transition-colors flex items-center gap-2"
            title="Review all results"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            Review
          </button>
        </div>
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/components/canvas/CanvasToolbar.tsx
git commit -m "feat(toolbar): add Run All and Review Results buttons"
```

---

## Task 13: Initialize Agents on Toolbar Node Creation

**Files:**
- Modify: `apps/web/components/canvas/CanvasToolbar.tsx`

When a user creates a node via the toolbar skill grid, it should also get an agent.

- [ ] **Step 1: Add agent initialization imports**

Add to the imports:

```typescript
import { getSkillPrompt } from "@/lib/agent-skill-prompts";
```

- [ ] **Step 2: Update handleCardClick to initialize agent**

In the `handleCardClick` callback, after `addNode(...)`, add agent initialization:

```typescript
  const handleCardClick = useCallback(
    (template: SkillTemplate) => {
      const pos = getViewportCenter();
      const data: Record<string, unknown> = { title: template.label };
      if (template.nodeKind === "folder") {
        data.childCanvasId = `child-${Date.now()}`;
      }
      const nodeId = addNode(template.nodeKind, pos, data);

      // Initialize agent for this node (skip folders)
      if (template.nodeKind !== "folder") {
        const { initNodeAgent } = useMissionCanvasStore.getState();
        initNodeAgent(nodeId, {
          systemPrompt: getSkillPrompt(template.id),
          model: "claude-sonnet-4-5",
          skillTemplateId: template.id,
          status: "idle",
          results: [],
          unseenCount: 0,
        });
      }

      setOpen(false);
    },
    [addNode, getViewportCenter],
  );
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/canvas/CanvasToolbar.tsx
git commit -m "feat(toolbar): auto-initialize agent when creating nodes from skill grid"
```

---

## Task 14: Mount Agent Route on Server (Optional Enhancement)

**Files:**
- Create: `apps/server/routes/agent-run.ts` (optional dedicated route)
- Modify: `apps/server/index.ts` (if creating dedicated route)

The current implementation reuses `/api/chat` for agent execution (which works — the agent store calls it with a system prompt). A dedicated `/api/agent/run` endpoint is a future optimization for adding agent-specific features (parallel execution, result validation, etc.).

For now, this is **out of scope** — the existing `/api/chat` endpoint handles everything the agent store needs.

- [ ] **Step 1: Verify existing /api/chat supports all agent needs**

The `/api/chat` endpoint already supports:
- `systemPrompt` field — used for skill prompts
- `resume` / `conversationId` — agent conversation persistence
- `model` — per-agent model selection
- `mode: "create"` — write tools enabled
- SSE streaming — real-time results

No server changes needed for this phase.

- [ ] **Step 2: Commit (docs only)**

```bash
git commit --allow-empty -m "docs: verify /api/chat supports agent execution — no server changes needed"
```

---

## Verification

Run the dev server and test the complete flow:

```bash
cd /Users/danyl/Github/Planet-mobile/apps/web && npx next dev --port 3000 &
cd /Users/danyl/Github/Planet-mobile/apps/server && bun --hot index.ts &
```

1. **Visit** `http://localhost:3000/canvas`
2. **Click `+`** on tab bar → kickoff overlay opens
3. **Complete kickoff conversation** → AI outputs moves → click "Start Mission"
4. **Canvas populates** with nodes, each showing an "idle" status dot and "Run ▸" button
5. **Click "Run ▸"** on any node → status dot turns amber/pulsing, "Running..." shows
6. **Wait for completion** → status dot turns green, results badge appears with count
7. **Click "Results"** on the node → slide-up panel shows all results with approve/reject buttons
8. **Click "Review (N)"** in the panel → full-screen Tinder selector opens
9. **Swipe right** (or press →) to approve, **swipe left** (or press ←) to reject
10. **Progress dots** track position through the stack
11. **After all reviewed** → selector closes, results show check/cross marks in panel
12. **Click "Run All"** on toolbar → all idle agents start executing simultaneously
13. **Visit** `/canvas/results` → full-screen selector with all results across all nodes
14. **Press Escape** → returns to canvas
