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
