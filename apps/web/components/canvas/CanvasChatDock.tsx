"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useCanvasChatStore,
  MODELS,
  type SkillEntry,
} from "@/lib/canvas-chat-store";
import {
  useMissionCanvasStore,
  type ChatMessage,
} from "@/lib/mission-canvas-store";
import { teamMembersMock } from "@planet-earth/shared";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const CURRENT_USER_ID = "tm1";

/* ── Anthropic Claude logo ─────────────────────────────────────── */

function ClaudeMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden role="img">
      <g fill="#D97757">
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse
            key={i}
            cx="16"
            cy="16"
            rx="2.4"
            ry="13"
            transform={`rotate(${(i * 180) / 8} 16 16)`}
          />
        ))}
      </g>
    </svg>
  );
}

/* ── Constants ─────────────────────────────────────────────────── */

const SLASH_COMMANDS = [
  { cmd: "/search", desc: "Search your brain", template: "Search my brain for " },
  { cmd: "/capture", desc: "Capture a thought", template: "Capture this thought: " },
  { cmd: "/brain", desc: "Brain stats", template: "Give me an overview of my brain — stats, top entities, recent thoughts." },
  { cmd: "/clear", desc: "Clear conversation", template: null as string | null },
] as const;

const SOURCE_LABELS: Record<string, string> = {
  Superpowers: "Superpowers",
  Cowork: "Cowork",
  Official: "Official",
  Codex: "Codex",
  Local: "Local",
  Higgsfield: "Higgsfield",
  Arcads: "Arcads",
  Brain: "Brain",
};

const AI_DOCK_CLASS =
  "fixed bottom-6 right-6 z-[80] w-[400px] max-w-[92vw] h-[560px] max-h-[85vh] flex flex-col bg-[#1a1a1f]/95 backdrop-blur-2xl rounded-3xl border border-white/[0.08] shadow-2xl shadow-black/60 overflow-hidden";

const TEAM_DOCK_CLASS =
  "fixed top-16 right-3 bottom-3 z-[80] w-[400px] max-w-[92vw] flex flex-col bg-[#1a1a1f]/95 backdrop-blur-2xl rounded-3xl border border-white/[0.08] shadow-2xl shadow-black/60 overflow-hidden";

/* ─────────────────────────────────────────────────────────────────
 * Selection Context Chips
 * ──────────────────────────────────────────────────────────────── */

function SelectionChips() {
  const selectedNodeIds = useMissionCanvasStore((s) => s.selectedNodeIds);
  const nodes = useMissionCanvasStore((s) => s.nodes);
  const setSelectedNodeIds = useMissionCanvasStore((s) => s.setSelectedNodeIds);

  if (selectedNodeIds.length === 0) return null;

  const selectedNodes = nodes.filter((n) => selectedNodeIds.includes(n.id));

  return (
    <div className="flex flex-wrap gap-1.5 px-1 pb-2">
      {selectedNodes.map((node) => (
        <span
          key={node.id}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.08] border border-white/[0.1] text-white/70 text-[11px]"
        >
          <span className="text-white/40">&#128204;</span>
          {(node.data.title as string) ?? node.id}
          <button
            type="button"
            onClick={() => setSelectedNodeIds(selectedNodeIds.filter((id) => id !== node.id))}
            className="ml-0.5 text-white/30 hover:text-white/60"
          >
            &times;
          </button>
        </span>
      ))}
    </div>
  );
}

/* ── Build context prefix from selected nodes ──────────────────── */

function buildContextPrefix(
  selectedNodeIds: string[],
  nodes: { id: string; type?: string; data: Record<string, unknown> }[],
): string {
  if (selectedNodeIds.length === 0) return "";

  const selected = nodes.filter((n) => selectedNodeIds.includes(n.id));
  if (selected.length === 0) return "";

  const lines = selected.map((n) => {
    const parts: string[] = [];
    parts.push(`"${(n.data.title as string) ?? n.id}"`);
    parts.push(`(${n.type ?? "node"})`);
    if (n.data.assigneeName) parts.push(`— assigned to @${n.data.assigneeName}`);
    if (n.data.badgeCount) parts.push(`${n.data.badgeCount} sub-tasks`);
    return `- ${parts.join(" ")}`;
  });

  return `[Context — Selected nodes on canvas:]\n${lines.join("\n")}\n\n[User message:]\n`;
}

/* ─────────────────────────────────────────────────────────────────
 * Team chat dock
 * ──────────────────────────────────────────────────────────────── */

function TeamChatDock({ onClose }: { onClose: () => void }) {
  const teamMessages = useMissionCanvasStore((s) => s.teamMessages);
  const addTeamMessage = useMissionCanvasStore((s) => s.addTeamMessage);
  const teamMembers = useMissionCanvasStore((s) => s.teamMembers);
  const setTeamMembers = useMissionCanvasStore((s) => s.setTeamMembers);

  const [input, setInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  // Initialize team members from mock
  useEffect(() => {
    if (teamMembers.length === 0) {
      setTeamMembers(teamMembersMock);
    }
  }, [teamMembers.length, setTeamMembers]);

  // Seed mock messages
  const seededRef = useRef(false);
  useEffect(() => {
    if (!seededRef.current && teamMessages.length === 0) {
      seededRef.current = true;
      const m2 = teamMembersMock[1]; // Maya
      const m3 = teamMembersMock[2]; // Kai
      addTeamMessage({
        id: "seed-1",
        role: "member",
        authorId: m2.id,
        authorName: m2.displayName,
        authorAvatarUrl: m2.avatarUrl,
        text: "Hey! I've started scouting locations for the shoot. Found two great options so far.",
      });
      addTeamMessage({
        id: "seed-2",
        role: "member",
        authorId: m3.id,
        authorName: m3.displayName,
        authorAvatarUrl: m3.avatarUrl,
        text: "Nice! Can you share photos? I need to check lighting conditions for camera setup.",
      });
    }
  }, [teamMessages.length, addTeamMessage]);

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [teamMessages]);

  const send = () => {
    const t = input.trim();
    if (!t) return;
    const me = teamMembersMock.find((m) => m.id === CURRENT_USER_ID) ?? teamMembersMock[0];
    addTeamMessage({
      id: `t-${Date.now()}`,
      role: "member",
      authorId: me.id,
      authorName: me.displayName,
      authorAvatarUrl: me.avatarUrl,
      text: t,
    });
    setInput("");
  };

  const onlineCount = teamMembers.filter((m) => m.isOnline).length;

  return (
    <div className={TEAM_DOCK_CLASS}>
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/[0.05]">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Stacked avatars */}
          <div className="flex -space-x-2 flex-shrink-0">
            {teamMembers.slice(0, 4).map((m) => (
              <img
                key={m.id}
                src={m.avatarUrl}
                alt={m.displayName}
                className="w-8 h-8 rounded-full border-2 border-[#1a1a1f] object-cover"
              />
            ))}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-semibold leading-tight truncate">Team</p>
            <p className="text-white/45 text-[11px] leading-tight flex items-center gap-1.5">
              <span>{teamMembers.length} member{teamMembers.length !== 1 ? "s" : ""}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              <span>{onlineCount} online</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => alert("Voice call (coming soon)")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.06] text-white/85 text-xs font-medium hover:bg-white/[0.1]"
            title="Start voice call"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Call
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md text-white/40 hover:text-white hover:bg-white/[0.06] flex items-center justify-center"
            title="Close"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      <div ref={threadRef} className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-1">
        {teamMessages.length === 0 ? (
          <div className="flex-1 flex items-end justify-center pb-2">
            <p className="text-white/35 text-xs">No messages yet. Say something!</p>
          </div>
        ) : (
          teamMessages.map((m, i) => {
            const isOwn = m.authorId === CURRENT_USER_ID;
            const prevMsg = teamMessages[i - 1];
            const sameAuthor = prevMsg?.authorId === m.authorId;

            return (
              <div key={m.id} className={`flex ${isOwn ? "justify-end" : "justify-start"} ${!sameAuthor && i > 0 ? "mt-3" : "mt-0.5"}`}>
                {!isOwn && (
                  <div className="flex-shrink-0 w-9 mr-2">
                    {!sameAuthor ? (
                      <img
                        src={m.authorAvatarUrl}
                        alt={m.authorName ?? ""}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8" />
                    )}
                  </div>
                )}
                <div className={`max-w-[75%] ${isOwn ? "" : ""}`}>
                  {!sameAuthor && !isOwn && (
                    <p className="text-white/40 text-[11px] font-medium mb-0.5 pl-1">
                      {m.authorName}
                    </p>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-1.5 text-[12px] ${
                      isOwn
                        ? "bg-white/[0.12] border border-white/[0.08] text-white"
                        : "bg-white/[0.05] border border-white/[0.04] text-white/85"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 pb-3 pt-1">
        <input ref={fileRef} type="file" className="hidden" onChange={() => {}} />
        <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] px-2.5 py-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white/85"
            title="Attach a file"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Type Something"
            className="flex-1 bg-transparent text-white text-[13px] placeholder:text-white/30 focus:outline-none"
          />
          <button
            type="button"
            onClick={send}
            disabled={!input.trim()}
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.06] text-white/60 hover:bg-white hover:text-black disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/[0.06] disabled:hover:text-white/60"
            title="Send"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 * AI Chat dock — real SSE streaming
 * ──────────────────────────────────────────────────────────────── */

function AiChatDock({ onClose }: { onClose: () => void }) {
  const [input, setInput] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState("");
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { availableSkills, setAvailableSkills, setSkillSystemPrompt, selectedModel, setSelectedModel, skillSystemPrompt } =
    useCanvasChatStore();

  const aiMessages = useMissionCanvasStore((s) => s.aiMessages);
  const aiStreaming = useMissionCanvasStore((s) => s.aiStreaming);
  const addAiMessage = useMissionCanvasStore((s) => s.addAiMessage);
  const setAiMessages = useMissionCanvasStore((s) => s.setAiMessages);
  const setAiStreaming = useMissionCanvasStore((s) => s.setAiStreaming);
  const setAiConversation = useMissionCanvasStore((s) => s.setAiConversation);
  const aiConversationId = useMissionCanvasStore((s) => s.aiConversationId);
  const aiSessionId = useMissionCanvasStore((s) => s.aiSessionId);
  const appendToLastAiMessage = useMissionCanvasStore((s) => s.appendToLastAiMessage);
  const addNode = useMissionCanvasStore((s) => s.addNode);

  const selectedNodeIds = useMissionCanvasStore((s) => s.selectedNodeIds);
  const nodes = useMissionCanvasStore((s) => s.nodes);

  /* Click outside closes model picker */
  useEffect(() => {
    if (!modelPickerOpen) return;
    const onClick = (e: MouseEvent) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target as Node)) {
        setModelPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [modelPickerOpen]);

  /* Fetch skills */
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/skills`);
        const data = await resp.json();
        if (Array.isArray(data)) setAvailableSkills(data);
      } catch {}
    })();
  }, [setAvailableSkills]);

  /* Auto-scroll on new messages */
  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [aiMessages]);

  /* Escape closes palette */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && paletteOpen) setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

  const filter = paletteFilter.toLowerCase();
  const matchedBuiltin = useMemo(
    () => SLASH_COMMANDS.filter((c) => c.cmd.slice(1).startsWith(filter)),
    [filter],
  );
  const matchedSkills = useMemo(
    () =>
      (Array.isArray(availableSkills) ? availableSkills : []).filter(
        (s) =>
          !filter ||
          s.id.toLowerCase().includes(filter) ||
          s.name.toLowerCase().includes(filter) ||
          s.source.toLowerCase().includes(filter),
      ),
    [availableSkills, filter],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const v = e.target.value;
      setInput(v);
      if (v.startsWith("/") && !v.slice(1).includes(" ")) {
        setPaletteFilter(v.slice(1));
        setPaletteOpen(true);
      } else if (paletteOpen && !v.startsWith("/")) {
        setPaletteOpen(false);
      }
    },
    [paletteOpen],
  );

  const selectCommand = useCallback(
    (cmd: (typeof SLASH_COMMANDS)[number]) => {
      setPaletteOpen(false);
      if (cmd.cmd === "/clear") {
        setAiMessages([]);
        setInput("");
        return;
      }
      if (cmd.template) {
        setInput(cmd.template);
        setTimeout(() => inputRef.current?.focus(), 10);
      }
    },
    [setAiMessages],
  );

  const selectSkill = useCallback(
    async (skill: SkillEntry) => {
      setPaletteOpen(false);
      setInput(`Use the ${skill.name} skill — `);
      setTimeout(() => inputRef.current?.focus(), 10);
      try {
        const resp = await fetch(`${API_BASE}/api/skills/${skill.id}/content`);
        if (resp.ok) {
          const { content } = await resp.json();
          if (content) setSkillSystemPrompt(content);
        }
      } catch {}
    },
    [setSkillSystemPrompt],
  );

  /* ── Real submit with SSE streaming ────────────────────────── */

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || aiStreaming) return;

    // Build context prefix from selected nodes
    const contextPrefix = buildContextPrefix(selectedNodeIds, nodes);
    const fullPrompt = contextPrefix + text;

    // Add user message
    addAiMessage({
      id: `u-${Date.now()}`,
      role: "user",
      text,
    });
    setInput("");
    setPaletteOpen(false);

    // Create placeholder for assistant response
    const assistantMsgId = `a-${Date.now()}`;
    addAiMessage({
      id: assistantMsgId,
      role: "assistant",
      text: "",
    });

    setAiStreaming(true);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: fullPrompt,
          model: selectedModel.id,
          maxTurns: 10,
          mode: "create",
          resume: aiSessionId,
          conversationId: aiConversationId,
          systemPrompt: skillSystemPrompt ?? undefined,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => "Unknown error");
        appendToLastAiMessage(`Error: ${resp.status} — ${errText}`);
        setAiStreaming(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) {
        appendToLastAiMessage("No response stream available.");
        setAiStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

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
                  setAiConversation(event.conversationId, event.session_id);
                }
                break;

              case "text":
                if (event.text) {
                  appendToLastAiMessage(event.text);
                }
                break;

              case "tool_use":
                // Could show tool indicator
                break;

              case "result":
                // Final result — could parse for structured steps
                break;

              case "error":
                appendToLastAiMessage(`\n\n[Error: ${event.message ?? "Unknown"}]`);
                break;
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        appendToLastAiMessage(
          `\n\n[Connection error: ${err?.message ?? "Failed to reach server"}]`,
        );
      }
    } finally {
      setAiStreaming(false);
      abortRef.current = null;
    }
  }, [
    input,
    aiStreaming,
    selectedNodeIds,
    nodes,
    addAiMessage,
    setAiStreaming,
    selectedModel.id,
    aiSessionId,
    aiConversationId,
    skillSystemPrompt,
    appendToLastAiMessage,
    setAiConversation,
  ]);

  const onPlusClick = () => {
    setPaletteOpen((o) => !o);
    setPaletteFilter("");
    setTimeout(() => inputRef.current?.focus(), 10);
  };

  const onFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setInput((prev) => `${prev}${prev ? " " : ""}[${f.name}] `);
    e.target.value = "";
    setTimeout(() => inputRef.current?.focus(), 10);
    setPaletteOpen(false);
  };

  /* ── Parse numbered steps from AI response for "Add to canvas" ── */

  const parseSteps = (text: string): string[] => {
    const stepRegex = /^\s*(\d+)\.\s+(.+)$/gm;
    const steps: string[] = [];
    let match;
    while ((match = stepRegex.exec(text)) !== null) {
      steps.push(match[2].trim());
    }
    return steps;
  };

  const handleAddStep = (stepText: string, msgIndex: number) => {
    // Place new nodes at staggered positions
    const existingCount = nodes.length;
    const x = -200 + (existingCount % 4) * 280;
    const y = Math.floor(existingCount / 4) * 260 + 300;
    addNode("widget", { x, y }, { title: stepText, prefix: "Step" });
  };

  return (
    <div className={AI_DOCK_CLASS}>
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/[0.05]">
        <div className="relative" ref={modelPickerRef}>
          <button
            type="button"
            onClick={() => setModelPickerOpen((o) => !o)}
            className="flex items-center gap-2 min-w-0 px-2 py-1 rounded-lg hover:bg-white/[0.06] transition-colors"
            title="Change model"
          >
            <ClaudeMark size={18} />
            <span className="text-white text-sm font-semibold truncate">
              {selectedModel.label}
            </span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-white/50"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {modelPickerOpen && (
            <div className="absolute top-full left-0 mt-1 w-56 rounded-xl bg-[#1c1c22]/95 backdrop-blur-xl border border-white/[0.1] shadow-2xl shadow-black/60 overflow-hidden z-10">
              <div className="px-3 py-2 border-b border-white/[0.06]">
                <p className="text-white/30 text-[10px] uppercase tracking-wider font-medium">
                  Model
                </p>
              </div>
              {MODELS.map((m) => {
                const active = m.id === selectedModel.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel({ id: m.id, label: m.label });
                      setModelPickerOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.06] text-left"
                  >
                    <ClaudeMark size={14} />
                    <span className="text-white/85 text-[13px] flex-1">{m.label}</span>
                    {active && (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        className="text-white"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          {aiStreaming && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="w-7 h-7 rounded-md text-amber-400/70 hover:text-amber-400 hover:bg-white/[0.06] flex items-center justify-center"
              title="Stop generating"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => setAiMessages([])}
            className="w-7 h-7 rounded-md text-white/40 hover:text-white hover:bg-white/[0.06] flex items-center justify-center"
            title="Clear conversation"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18" />
              <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md text-white/40 hover:text-white hover:bg-white/[0.06] flex items-center justify-center"
            title="Close"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      <div ref={threadRef} className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {aiMessages.length === 0 ? (
          <div className="text-white/55 text-[13px] leading-relaxed">
            <p>
              I can help you plan and execute your mission. Select nodes on the
              canvas for context, then ask me anything.
            </p>
            <ul className="mt-3 space-y-1.5 list-disc pl-5 text-white/40">
              <li>&ldquo;Break this mission into steps&rdquo;</li>
              <li>&ldquo;Find a director for this shoot&rdquo;</li>
              <li>&ldquo;What&apos;s the budget breakdown?&rdquo;</li>
            </ul>
          </div>
        ) : (
          aiMessages.map((m, i) =>
            m.role === "user" ? (
              <div
                key={m.id}
                className="self-end max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] bg-white/[0.08] border border-white/[0.06] text-white"
              >
                {m.text}
              </div>
            ) : (
              <div key={m.id} className="self-start max-w-[92%]">
                <div className="text-[13px] text-white/85 leading-relaxed whitespace-pre-wrap">
                  {m.text}
                  {aiStreaming && i === aiMessages.length - 1 && (
                    <span className="inline-block w-1.5 h-4 bg-white/50 ml-0.5 animate-pulse" />
                  )}
                </div>
                {/* "Add to canvas" buttons for numbered steps */}
                {!aiStreaming && (() => {
                  const steps = parseSteps(m.text);
                  if (steps.length < 2) return null;
                  return (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {steps.map((step, si) => (
                        <button
                          key={si}
                          type="button"
                          onClick={() => handleAddStep(step, i)}
                          className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08] text-white/50 text-[11px] hover:bg-white/[0.12] hover:text-white/80 transition-colors"
                        >
                          + Add &ldquo;{step.slice(0, 30)}{step.length > 30 ? "..." : ""}&rdquo;
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          steps.forEach((step, si) => handleAddStep(step, i));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.12] border border-white/[0.1] text-white/70 text-[11px] hover:bg-white/[0.2] hover:text-white transition-colors font-medium"
                      >
                        + Add all {steps.length} steps
                      </button>
                    </div>
                  );
                })()}
              </div>
            ),
          )
        )}
      </div>

      <div className="relative px-3 pb-3 pt-1">
        {/* Slash command / skills palette */}
        {paletteOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 max-h-[280px] overflow-y-auto rounded-2xl bg-[#1c1c22]/95 backdrop-blur-xl border border-white/[0.08] shadow-2xl shadow-black/60">
            <div className="px-3 pt-2.5 pb-1">
              <span className="text-white/25 text-[10px] uppercase tracking-wider font-medium">
                Attach
              </span>
            </div>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                fileRef.current?.click();
                setPaletteOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-2 hover:bg-white/[0.06] text-left"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/60">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="9" cy="9" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <span className="text-white/75 text-[13px]">Image or file&hellip;</span>
            </button>

            {matchedBuiltin.length > 0 && (
              <>
                <div className="px-3 pt-2.5 pb-1 border-t border-white/[0.04]">
                  <span className="text-white/25 text-[10px] uppercase tracking-wider font-medium">
                    Commands
                  </span>
                </div>
                {matchedBuiltin.map((cmd) => (
                  <button
                    key={cmd.cmd}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCommand(cmd);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 hover:bg-white/[0.06] text-left"
                  >
                    <span className="text-white/75 text-[13px] font-mono w-20 flex-shrink-0">
                      {cmd.cmd}
                    </span>
                    <span className="text-white/35 text-[12px] truncate">{cmd.desc}</span>
                  </button>
                ))}
              </>
            )}

            {matchedSkills.length > 0 && (
              <>
                <div className="px-3 pt-2.5 pb-1 border-t border-white/[0.04]">
                  <span className="text-white/25 text-[10px] uppercase tracking-wider font-medium">
                    Skills ({matchedSkills.length})
                  </span>
                </div>
                {matchedSkills.slice(0, 30).map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectSkill(skill);
                    }}
                    className="w-full flex items-start gap-3 px-4 py-2 hover:bg-white/[0.06] text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-white/75 text-[13px] font-medium truncate">
                          {skill.name}
                        </span>
                        <span className="text-white/30 text-[10px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] flex-shrink-0">
                          {SOURCE_LABELS[skill.source] ?? skill.source}
                        </span>
                      </div>
                      {skill.description && (
                        <p className="text-white/30 text-[11px] mt-0.5 line-clamp-1">
                          {skill.description}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </>
            )}

            {matchedBuiltin.length === 0 && matchedSkills.length === 0 && filter && (
              <div className="px-4 py-3 text-white/30 text-xs">
                No matches for &ldquo;{filter}&rdquo;
              </div>
            )}
          </div>
        )}

        <input ref={fileRef} type="file" className="hidden" onChange={onFileChosen} />

        <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] px-2.5 py-2">
          {/* Selection chips */}
          <SelectionChips />

          <textarea
            ref={inputRef}
            value={input}
            onChange={handleChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={
              selectedNodeIds.length > 0
                ? "Ask about selected nodes..."
                : "Choose preset or start with prompt..."
            }
            rows={1}
            className="w-full bg-transparent text-white text-[13px] placeholder:text-white/30 resize-none focus:outline-none px-1.5 py-1 leading-snug"
          />
          <div className="flex items-center justify-between mt-1.5">
            <button
              type="button"
              onClick={onPlusClick}
              title="Skills, commands, attachments"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                paletteOpen
                  ? "bg-white/15 text-white"
                  : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white/85"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={!input.trim() || aiStreaming}
              title="Send (Enter)"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.06] text-white/60 hover:bg-white hover:text-black disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/[0.06] disabled:hover:text-white/60 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 * Spawned Agent Bubble
 * ──────────────────────────────────────────────────────────────── */

function SpawnedAgentBubbles() {
  const spawnedAgents = useMissionCanvasStore((s) => s.spawnedAgents);
  const toggleAgentMinimized = useMissionCanvasStore((s) => s.toggleAgentMinimized);

  if (spawnedAgents.length === 0) return null;

  return (
    <div className="fixed right-4 top-20 z-[70] flex flex-col gap-3">
      {spawnedAgents.map((agent) => (
        <div key={agent.id}>
          {agent.minimized ? (
            <button
              type="button"
              onClick={() => toggleAgentMinimized(agent.id)}
              className="relative w-10 h-10 rounded-full bg-[#1a1a1f] border border-white/10 shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
              title={agent.task}
            >
              <ClaudeMark size={16} />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1a1a1f] ${
                  agent.status === "running"
                    ? "bg-amber-400 animate-pulse"
                    : agent.status === "complete"
                      ? "bg-emerald-400"
                      : "bg-red-400"
                }`}
              />
            </button>
          ) : (
            <div className="w-72 max-h-80 bg-[#1a1a1f]/95 backdrop-blur-2xl rounded-2xl border border-white/[0.08] shadow-2xl overflow-hidden flex flex-col">
              <header className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06]">
                <div className="flex items-center gap-2 min-w-0">
                  <ClaudeMark size={14} />
                  <span className="text-white/70 text-[12px] font-medium truncate">
                    {agent.task.slice(0, 40)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      agent.status === "running"
                        ? "bg-amber-400 animate-pulse"
                        : agent.status === "complete"
                          ? "bg-emerald-400"
                          : "bg-red-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleAgentMinimized(agent.id)}
                    className="w-5 h-5 rounded text-white/30 hover:text-white/60 flex items-center justify-center"
                    title="Minimize"
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>
                </div>
              </header>
              <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1.5 max-h-48">
                {agent.messages.length === 0 ? (
                  <p className="text-white/25 text-[11px]">
                    {agent.status === "running" ? "Working..." : "No output yet."}
                  </p>
                ) : (
                  agent.messages.map((msg) => (
                    <div key={msg.id} className="text-white/70 text-[11px] leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 * Orchestrator — only one dock open at a time
 * ──────────────────────────────────────────────────────────────── */

export function CanvasChatDock() {
  const dockView = useCanvasChatStore((s) => s.dockView);
  const setDockView = useCanvasChatStore((s) => s.setDockView);

  return (
    <>
      <SpawnedAgentBubbles />

      {dockView === "team" ? (
        <TeamChatDock onClose={() => setDockView("none")} />
      ) : dockView === "ai" ? (
        <AiChatDock onClose={() => setDockView("none")} />
      ) : (
        // Closed: floating Claude bubble (bottom-right) opens AI
        <button
          type="button"
          onClick={() => setDockView("ai")}
          title="Claude"
          className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-[#1a1a1f] shadow-2xl shadow-black/40 flex items-center justify-center border border-white/10 hover:scale-105 active:scale-95 transition-transform"
        >
          <ClaudeMark size={22} />
        </button>
      )}
    </>
  );
}
