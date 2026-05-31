"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ReactFlowProvider } from "@xyflow/react";
import {
  useCanvasChatStore,
  MODELS,
  type ConversationMeta,
} from "@/lib/canvas-chat-store";
import { CanvasChatInput } from "@/components/canvas/CanvasChatInput";

const ChatCanvas = dynamic(() => import("@/components/canvas/ChatCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-5 h-5 border-2 border-white/10 border-t-white/40 rounded-full animate-spin" />
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Projects ────────────────────────────────────────────────── */

const PROJECTS = [
  { name: "Planet.Earth", initials: "PE", accent: "#346886" },
  { name: "Elixr", initials: "EX", accent: "#3eb293" },
  { name: "House of Beauty", initials: "HB", accent: "#d66dae" },
  { name: "Open Brain", initials: "OB", accent: "#8b7ec8" },
  { name: "Canvas", initials: "CV", accent: "#e99a4e" },
  { name: "Undercover Monsters", initials: "UM", accent: "#e06060" },
  { name: "Safe Pulse", initials: "SP", accent: "#5bc0a0" },
];

/* ── Helpers ──────────────────────────────────────────────────── */

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function avatarColor(str: string): string {
  const colors = [
    "#e99a4e", "#346886", "#3eb293", "#d66dae", "#5faadf",
    "#e06060", "#8b7ec8", "#e8c03a", "#4ea0c8", "#5bc0a0",
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

const CHAT_ICONS = [
  "M2 16c4-4 8-8 16-10M6 18c3-3 6-6 12-8",
  "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM16 8a3 3 0 1 0 0 6",
  "M4 6h16M4 12h16M4 18h16",
  "M12 2l10 10-10 10L2 12z",
  "M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4",
  "M2 18l3-8 4 4 3-10 3 10 4-4 3 8H2z",
  "M13 2L3 14h9l-1 8 10-12h-9l1-8",
  "M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0M2 18c2-3 4-3 6 0s4 3 6 0 4-3 6 0",
];

/* ════════════════════════════════════════════════════════════════
   MAIN PAGE
   ════════════════════════════════════════════════════════════════ */

export default function DOTPage() {
  const [view, setView] = useState<"home" | "canvas">("home");
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const streamRef = useRef<string>("");
  const rafRef = useRef<number | null>(null);

  const store = useCanvasChatStore();
  const {
    nodes,
    conversationId,
    sessionId,
    streaming,
    selectedModel,
    skillSystemPrompt,
    conversations,
    setConversation,
    setStreaming,
    addPromptNode,
    addArtifactNode,
    appendToArtifact,
    setArtifactStatus,
    addToolToArtifact,
    setSkillSystemPrompt,
    setConversations,
    loadConversation,
    clearCanvas,
  } = store;

  /* ── Load conversations ── */

  const loadConversations = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/chat/sessions`);
      const data = await resp.json();
      setConversations(data);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    }
  }, [setConversations]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  /* ── Select an existing conversation ── */

  const selectChat = useCallback(
    async (id: string) => {
      try {
        const resp = await fetch(`${API_BASE}/api/chat/sessions/${id}`);
        const conv = await resp.json();
        if (!conv?.messages) return;
        loadConversation(
          conv.messages.map((m: { role: string; text: string; tools?: string[] }) => ({
            role: m.role === "user" ? ("user" as const) : ("dot" as const),
            text: m.text,
            tools: m.tools,
          })),
          conv.id,
          conv.sessionId,
        );
        setView("canvas");
        setSidebarOpen(false);
      } catch (err) {
        console.error("Failed to load conversation:", err);
      }
    },
    [loadConversation],
  );

  const deleteConversation = useCallback(
    async (id: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      try {
        await fetch(`${API_BASE}/api/chat/sessions/${id}`, { method: "DELETE" });
        loadConversations();
      } catch {}
    },
    [loadConversations],
  );

  const saveToBrain = useCallback(async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await fetch(`${API_BASE}/api/chat/sessions/${id}/save`, { method: "POST" });
    } catch {}
  }, []);

  /* ── Send message (SSE) ── */

  const sendMessage = useCallback(
    async (prompt: string) => {
      if (streaming) return;

      // Ensure we're on the canvas view
      if (view !== "canvas") setView("canvas");

      // Calculate position for new nodes
      const existingCount = nodes.filter((n) => n.type === "prompt").length;
      const x = existingCount * 550;
      const y = 0;

      // Create prompt + artifact nodes
      const promptId = addPromptNode(prompt, { x, y }, selectedModel.label);
      const artifactId = addArtifactNode(promptId);
      setStreaming(true);

      // Batch text streaming via rAF
      let pendingText = "";
      const flushText = () => {
        if (pendingText) {
          appendToArtifact(artifactId, pendingText);
          pendingText = "";
        }
        rafRef.current = null;
      };

      try {
        const body: Record<string, unknown> = {
          prompt: activeProject ? `[Project: ${activeProject}]\n\n${prompt}` : prompt,
          model: selectedModel.id,
          maxTurns: 10,
          mode: "create",
        };
        if (sessionId) body.resume = sessionId;
        if (conversationId) body.conversationId = conversationId;
        if (skillSystemPrompt) body.systemPrompt = skillSystemPrompt;

        const resp = await fetch(`${API_BASE}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const reader = resp.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        if (!reader) throw new Error("No response body");

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const parsed = JSON.parse(raw);

              // Session init
              if (parsed.session_id && parsed.conversationId) {
                setConversation(parsed.conversationId, parsed.session_id);
              } else if (parsed.session_id) {
                setConversation(conversationId ?? "", parsed.session_id);
              }

              // Text chunk — batch via rAF
              if (parsed.text) {
                pendingText += parsed.text;
                if (!rafRef.current) {
                  rafRef.current = requestAnimationFrame(flushText);
                }
              }

              // Tool use
              if (parsed.name) {
                addToolToArtifact(artifactId, parsed.name);
              }

              // Result
              if (parsed.subtype === "result" || parsed.result) {
                // Flush any remaining text
                flushText();
                setArtifactStatus(artifactId, "complete");
              }

              // Error in stream
              if (parsed.error) {
                flushText();
                appendToArtifact(artifactId, `\n\nError: ${parsed.error}`);
                setArtifactStatus(artifactId, "error");
              }
            } catch {
              // Skip unparseable lines
            }
          }
        }

        // Flush remaining
        flushText();
        setArtifactStatus(artifactId, "complete");
      } catch (err) {
        flushText();
        appendToArtifact(artifactId, `Error: ${(err as Error).message}`);
        setArtifactStatus(artifactId, "error");
      } finally {
        setStreaming(false);
        setSkillSystemPrompt(undefined);
        loadConversations();
      }
    },
    [
      streaming, view, nodes, activeProject, selectedModel, sessionId,
      conversationId, skillSystemPrompt, addPromptNode, addArtifactNode,
      appendToArtifact, setArtifactStatus, addToolToArtifact, setStreaming,
      setConversation, setSkillSystemPrompt, loadConversations,
    ],
  );

  /* ── Navigation ── */

  const enterProject = useCallback((name: string) => {
    setActiveProject(name);
    clearCanvas();
    setView("canvas");
  }, [clearCanvas]);

  const startNewChat = useCallback(() => {
    setActiveProject(null);
    clearCanvas();
    setView("canvas");
  }, [clearCanvas]);

  const backToHome = useCallback(() => {
    setView("home");
    setActiveProject(null);
    setSidebarOpen(false);
    loadConversations();
  }, [loadConversations]);

  /* ════════════════════════════════════════════════════════════════
     CANVAS VIEW
     ════════════════════════════════════════════════════════════════ */
  if (view === "canvas") {
    const hasNodes = nodes.length > 0;

    return (
      <ReactFlowProvider>
        <div className="h-screen w-screen overflow-hidden relative" style={{ background: "#0a0a0c" }}>

          {/* Top-left controls */}
          <div className="fixed top-4 left-4 z-50 flex items-center gap-2">
            <button
              onClick={backToHome}
              className="w-9 h-9 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.1] transition-all"
              title="Back"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="w-9 h-9 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.1] transition-all"
              title="Conversations"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </button>

            <button
              onClick={() => { clearCanvas(); }}
              className="w-9 h-9 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.1] transition-all"
              title="New chat"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>

            {activeProject && (
              <span className="text-white/30 text-[12px] font-medium px-2">
                {activeProject}
              </span>
            )}
          </div>

          {/* Conversation sidebar (slide-over) */}
          {sidebarOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/40"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="fixed top-0 left-0 bottom-0 z-50 w-[280px] bg-[#0e0e12] border-r border-white/[0.06] flex flex-col">
                <div className="px-4 py-4 border-b border-white/[0.04] flex items-center justify-between">
                  <span className="text-white/50 text-sm font-medium">Conversations</span>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="w-6 h-6 rounded flex items-center justify-center text-white/30 hover:text-white/60 transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
                  {conversations.length === 0 ? (
                    <div className="flex items-center justify-center h-32">
                      <p className="text-white/20 text-xs">No chats yet</p>
                    </div>
                  ) : (
                    conversations.map((conv) => (
                      <button
                        key={conv.id}
                        onClick={() => selectChat(conv.id)}
                        className="w-full text-left px-3 py-2.5 rounded-lg transition-colors group relative text-white/50 hover:bg-white/[0.04] hover:text-white/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] truncate flex-1">{conv.title}</span>
                          <span className="text-[10px] text-white/20 flex-shrink-0">{timeAgo(conv.updatedAt)}</span>
                        </div>
                        {conv.preview && (
                          <p className="text-white/25 text-[11px] mt-0.5 truncate">{conv.preview}</p>
                        )}
                        <div className="absolute right-1.5 top-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span
                            onClick={(e) => saveToBrain(conv.id, e)}
                            className="p-1 rounded text-purple-300/50 hover:text-purple-300 hover:bg-purple-500/10 cursor-pointer"
                            title="Save to brain"
                          >
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M12 2L2 7l10 5 10-5-10-5z" />
                              <path d="M2 17l10 5 10-5" />
                              <path d="M2 12l10 5 10-5" />
                            </svg>
                          </span>
                          <span
                            onClick={(e) => deleteConversation(conv.id, e)}
                            className="p-1 rounded text-red-400/30 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                            title="Delete"
                          >
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* Canvas — always visible */}
          <ChatCanvas />

          {/* Empty state overlay */}
          {!hasNodes && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <div className="text-center max-w-xl w-full px-8 pointer-events-auto">
                <h2 className="text-white text-[26px] font-bold mb-2">
                  {activeProject ? `What should we build in ${activeProject}?` : "What do you need?"}
                </h2>
                <p className="text-white/25 text-sm mb-2">
                  {activeProject
                    ? `Full brain context for ${activeProject}. Type / for skills.`
                    : "Search your brain, run skills, or just think out loud. Type / for commands."}
                </p>
              </div>
            </div>
          )}

          {/* Floating input bar */}
          <CanvasChatInput onSend={sendMessage} />
        </div>
      </ReactFlowProvider>
    );
  }

  /* ════════════════════════════════════════════════════════════════
     HOME — project folders at top, recent chats below
     ════════════════════════════════════════════════════════════════ */
  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col"
      style={{ background: "linear-gradient(180deg, #12100e 0%, #0a0a0c 50%)" }}
    >
      {/* Back button — fixed bottom-left */}
      <Link
        href="/"
        className="fixed bottom-6 left-6 z-[90] w-11 h-11 rounded-full bg-white/[0.08] backdrop-blur-2xl border border-white/[0.1] flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.14] transition-all shadow-lg shadow-black/30"
        title="Back to Planet"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </Link>

      {/* New chat — fixed bottom-right */}
      <button
        onClick={startNewChat}
        className="fixed bottom-6 right-6 z-[90] w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-2xl shadow-black/40 hover:scale-105 active:scale-95 transition-transform"
        title="New chat"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">

        {/* Project folders — horizontal scroll */}
        <div className="pt-6 pb-5">
          <h2 className="text-white/30 text-[11px] font-medium uppercase tracking-widest mb-3 px-6">
            Projects
          </h2>
          <div className="flex gap-3 overflow-x-auto px-5 pb-1" style={{ scrollbarWidth: "none" }}>
            {PROJECTS.map((project) => {
              const chatCount = conversations.filter((c) =>
                c.title.toLowerCase().includes(project.name.toLowerCase()),
              ).length;

              return (
                <button
                  key={project.name}
                  onClick={() => enterProject(project.name)}
                  className="flex-shrink-0 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
                >
                  <div className="flex items-end">
                    <div
                      className="h-[18px] px-3 rounded-t-lg flex items-center"
                      style={{ background: `${project.accent}20` }}
                    >
                      <span
                        className="text-[9px] font-bold tracking-wide"
                        style={{ color: `${project.accent}90` }}
                      >
                        {project.initials}
                      </span>
                    </div>
                    <div className="flex-1" />
                  </div>
                  <div
                    className="w-[140px] h-[80px] rounded-tr-xl rounded-b-xl relative overflow-hidden"
                    style={{
                      background: `linear-gradient(160deg, ${project.accent}18 0%, ${project.accent}0a 100%)`,
                      borderTop: `1px solid ${project.accent}20`,
                      borderRight: `1px solid ${project.accent}12`,
                      borderBottom: `1px solid ${project.accent}10`,
                      borderLeft: `1px solid ${project.accent}15`,
                    }}
                  >
                    {chatCount > 0 && (
                      <div className="absolute top-2.5 right-2.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                          style={{ background: project.accent }}
                        >
                          {chatCount}
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <p className="text-white/70 font-semibold text-[13px] leading-tight truncate group-hover:text-white transition-colors">
                        {project.name}
                      </p>
                      <p className="text-white/25 text-[10px] mt-0.5">
                        {chatCount > 0 ? `${chatCount} chat${chatCount !== 1 ? "s" : ""}` : "Empty"}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent chats */}
        <div className="px-5 pb-8">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-white/30 text-[11px] font-medium uppercase tracking-widest">
              Recent Chats
            </h2>
            {conversations.length > 0 && (
              <span className="text-white/15 text-[11px]">{conversations.length}</span>
            )}
          </div>

          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p className="text-white/25 text-sm">No conversations yet</p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv, i) => {
                const color = avatarColor(conv.title);
                const icon = CHAT_ICONS[i % CHAT_ICONS.length];
                return (
                  <button
                    key={conv.id}
                    onClick={() => selectChat(conv.id)}
                    className="w-full text-left flex items-center gap-3.5 px-3 py-3 rounded-xl hover:bg-white/[0.04] transition-colors group"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${color}18` }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d={icon} />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/70 text-[13px] font-medium truncate group-hover:text-white/90 transition-colors">
                        {conv.title}
                      </p>
                      {conv.preview && (
                        <p className="text-white/25 text-[11px] truncate mt-0.5">{conv.preview}</p>
                      )}
                    </div>
                    <span className="text-white/20 text-[11px] flex-shrink-0 self-start mt-1">
                      {timeAgo(conv.updatedAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
