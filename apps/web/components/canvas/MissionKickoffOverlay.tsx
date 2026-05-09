"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useWorkspaceStore } from "@/lib/workspace-store";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import {
  SKILL_TEMPLATES,
  getTemplateById,
  FREEFORM_BG,
  type SkillTemplate,
} from "@/lib/skill-templates";
import { getSkillPrompt } from "@/lib/agent-skill-prompts";
import type { NodeAgent } from "@planet-earth/shared";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Mission planner system prompt ───────────────────────────────── */

const AVAILABLE_TEMPLATES = SKILL_TEMPLATES.map(
  (t) => `- id: "${t.id}" — ${t.label}: ${t.description}`,
).join("\n");

const MISSION_PLANNER_PROMPT = `You are a mission planner for Planet.Earth — a creative workspace where users plan and execute projects with AI agents.

Your job is to run a short, focused kickoff conversation to understand what the user wants to accomplish, then output a structured plan of "moves" (canvas nodes) that will populate their workspace.

## Conversation flow

1. Start by asking: "What's the mission?" — keep it warm and brief.
2. Based on their answer, ask 1-2 focused follow-up questions. Pick from:
   - What's the deadline or timeframe?
   - What are the key deliverables?
   - Any specific people or roles needed?
   - What's the budget situation?
   Don't ask all of these — pick only what's relevant to their mission.
3. After you have enough context (usually 2-3 exchanges total), output your mission plan.

## Output format

When you're ready to output the plan, write a brief summary sentence, then output a JSON block wrapped in triple backticks with the language tag "json". The JSON must have this exact shape:

\`\`\`json
{"moves": [
  {"template": "template-id-or-null", "title": "Short title", "description": "One-line description"},
  ...
]}
\`\`\`

## Available templates

Map moves to these template IDs when they fit:

${AVAILABLE_TEMPLATES}

If no template fits, use \`"template": null\` — the system will create a generic task node.

## Rules

- Keep the conversation brief and natural — you're a creative collaborator, not a form.
- 4-8 moves is the sweet spot. Don't over-plan.
- Use the user's language in move titles (e.g. if they say "Monza" use "Scout Monza" not "Find a Location").
- Always output the JSON block when you have enough info — don't ask permission to create the plan.
- Do NOT use markdown headers or bullet lists for the plan itself — only the JSON block.`;

/* ── Types ────────────────────────────────────────────────────────── */

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

interface ParsedMove {
  template: string | null;
  title: string;
  description: string;
  resolved?: SkillTemplate;
}

/* ── Component ────────────────────────────────────────────────────── */

interface MissionKickoffOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function MissionKickoffOverlay({ open, onClose }: MissionKickoffOverlayProps) {
  const openMission = useWorkspaceStore((s) => s.openMission);
  const addNode = useMissionCanvasStore((s) => s.addNode);
  const initFromCanvas = useMissionCanvasStore((s) => s.initFromCanvas);
  const initNodeAgent = useMissionCanvasStore((s) => s.initNodeAgent);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [moves, setMoves] = useState<ParsedMove[] | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [sessionId, setSessionId] = useState<string | undefined>();

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Seed the conversation with AI greeting on open
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          text: "What's the mission?",
        },
      ]);
    }
  }, [open, messages.length]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, moves]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [open]);

  // Reset state when closing
  const handleClose = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    setStreaming(false);
    setMoves(null);
    setConversationId(undefined);
    setSessionId(undefined);
    onClose();
  }, [onClose]);

  // Parse moves JSON from AI text
  const parseMoves = useCallback((text: string): ParsedMove[] | null => {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
    if (!jsonMatch) return null;
    try {
      const parsed = JSON.parse(jsonMatch[1].trim());
      if (!parsed.moves || !Array.isArray(parsed.moves)) return null;
      return parsed.moves.map((m: any) => ({
        template: m.template ?? null,
        title: m.title ?? "Untitled",
        description: m.description ?? "",
        resolved: m.template ? getTemplateById(m.template) : undefined,
      }));
    } catch {
      return null;
    }
  }, []);

  // Send message
  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || streaming) return;

    // Add user message
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    // Create placeholder for assistant
    const assistantId = `a-${Date.now()}`;
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant", text: "" }]);
    setStreaming(true);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          model: "claude-sonnet-4-5",
          maxTurns: 4,
          mode: "brainstorm",
          resume: sessionId,
          conversationId,
          systemPrompt: MISSION_PLANNER_PROMPT,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => "Unknown error");
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, text: `Error: ${resp.status} — ${errText}` } : m,
          ),
        );
        setStreaming(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) {
        setStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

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
                if (event.conversationId) setConversationId(event.conversationId);
                if (event.session_id) setSessionId(event.session_id);
                break;
              case "text":
                if (event.text) {
                  fullText += event.text;
                  const ft = fullText; // capture for closure
                  setMessages((prev) =>
                    prev.map((m) => (m.id === assistantId ? { ...m, text: ft } : m)),
                  );
                }
                break;
              case "error":
                fullText += `\n\n[Error: ${event.message ?? "Unknown"}]`;
                const et = fullText;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, text: et } : m)),
                );
                break;
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }

      // Check for moves in the final text
      const parsed = parseMoves(fullText);
      if (parsed && parsed.length > 0) {
        setMoves(parsed);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: m.text + `\n\n[Connection error: ${err?.message ?? "Failed"}]` }
              : m,
          ),
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, [input, streaming, sessionId, conversationId, parseMoves]);

  // Start the mission — create nodes with edges and open canvas
  const startMission = useCallback(() => {
    if (!moves || moves.length === 0) return;

    const missionId = `mission-${Date.now()}`;

    // Initialize a blank canvas for this mission
    initFromCanvas({
      id: missionId,
      missionId,
      nodes: [],
      edges: [],
      deadlineAt: "",
      budgetRemaining: 0,
      budgetCurrency: "USD",
    });

    // Add each move as a node in a horizontal flow layout
    const nodeIds: string[] = [];
    moves.forEach((move, i) => {
      const template = move.resolved;
      const kind = template?.nodeKind ?? "widget";
      // Horizontal flow: nodes spaced apart with slight vertical offset for visual rhythm
      const x = i * 320;
      const y = 0;
      const id = addNode(kind, { x, y }, {
        title: move.title,
        description: move.description,
        templateId: move.template,
      });
      nodeIds.push(id);
    });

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

    // Connect nodes sequentially with edges
    if (nodeIds.length > 1) {
      const { edges } = useMissionCanvasStore.getState();
      const newEdges = [...edges];
      for (let i = 0; i < nodeIds.length - 1; i++) {
        newEdges.push({
          id: `edge-${nodeIds[i]}-${nodeIds[i + 1]}`,
          source: nodeIds[i],
          target: nodeIds[i + 1],
          type: "default",
          animated: false,
          style: {
            stroke: "rgba(255,255,255,0.35)",
            strokeWidth: 1,
          },
        });
      }
      useMissionCanvasStore.setState({ edges: newEdges });
    }

    // Open the mission tab
    openMission(missionId);
    handleClose();
  }, [moves, initFromCanvas, addNode, openMission, handleClose, initNodeAgent]);

  // Handle Enter to send
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  if (!open) return null;

  // Strip JSON block from display text
  const cleanText = (text: string) => text.replace(/```json[\s\S]*?```/g, "").trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08080d]/95 backdrop-blur-xl">
      {/* Close button */}
      <button
        type="button"
        onClick={handleClose}
        className="absolute top-6 right-6 w-10 h-10 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* Chat container */}
      <div className="w-full max-w-2xl h-full max-h-[80vh] flex flex-col">
        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-12 space-y-6">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-white text-black"
                    : "text-white/85"
                }`}
              >
                {msg.role === "assistant" ? (
                  <>
                    {cleanText(msg.text) || (streaming && msg.text === "" ? (
                      <span className="text-white/30 animate-pulse">Thinking...</span>
                    ) : null)}
                  </>
                ) : (
                  msg.text
                )}
              </div>
            </div>
          ))}

          {/* Move flow preview */}
          {moves && moves.length > 0 && (
            <div className="pt-4">
              <p className="text-white/40 text-xs uppercase tracking-wider font-medium mb-4 px-1">
                Your mission plan
              </p>
              <div className="relative">
                {moves.map((move, i) => {
                  const template = move.resolved;
                  const isLast = i === moves.length - 1;
                  return (
                    <div
                      key={i}
                      className="relative flex items-start gap-3"
                      style={{
                        animation: "skill-card-in 250ms ease-out both",
                        animationDelay: `${i * 60}ms`,
                      }}
                    >
                      {/* Step indicator + connector line */}
                      <div className="flex flex-col items-center flex-shrink-0 w-8">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold border"
                          style={{
                            background: template?.bg ?? FREEFORM_BG,
                            borderColor: "rgba(255,255,255,0.15)",
                            color: "rgba(255,255,255,0.9)",
                          }}
                        >
                          {i + 1}
                        </div>
                        {!isLast && (
                          <div className="w-px flex-1 min-h-[20px] bg-gradient-to-b from-white/20 to-white/5" />
                        )}
                      </div>

                      {/* Card content */}
                      <div className="flex-1 pb-4 min-w-0">
                        <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2.5 hover:bg-white/[0.06] transition-colors">
                          <span className="text-lg flex-shrink-0">{template?.emoji ?? "✦"}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-white/85 text-[14px] font-medium truncate">{move.title}</p>
                            <p className="text-white/35 text-[12px] truncate mt-0.5">{move.description}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Start Mission button */}
              <div className="flex justify-center mt-4">
                <button
                  type="button"
                  onClick={startMission}
                  className="px-8 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90 transition-colors"
                >
                  Start Mission
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        {!moves && (
          <div className="px-6 pb-8">
            <div className="relative flex items-end gap-3 bg-white/[0.06] border border-white/[0.08] rounded-2xl px-4 py-3">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Describe your mission..."
                rows={1}
                className="flex-1 bg-transparent text-white text-[15px] placeholder:text-white/25 outline-none resize-none max-h-32"
                style={{ height: "auto", minHeight: "24px" }}
                disabled={streaming}
              />
              <button
                type="button"
                onClick={submit}
                disabled={!input.trim() || streaming}
                className="flex-shrink-0 w-8 h-8 rounded-full bg-white text-black flex items-center justify-center disabled:opacity-30 transition-opacity"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
