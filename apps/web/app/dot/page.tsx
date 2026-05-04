"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import type { ConversationMeta } from "@/components/ConversationSidebar";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface Message {
  role: "user" | "dot";
  text: string;
  tools?: string[];
}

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

/* ── Models ──────────────────────────────────────────────────── */

const MODELS = [
  { id: "claude-opus-4-5", label: "Opus 4" },
  { id: "claude-sonnet-4-5", label: "Sonnet 4" },
  { id: "claude-haiku-4-5", label: "Haiku 4" },
];

/* ── Slash commands ───────────────────────────────────────────── */

const SLASH_COMMANDS = [
  { cmd: "/search", desc: "Search your brain", template: "Search my brain for ", source: "dot" },
  { cmd: "/capture", desc: "Capture a thought", template: "Capture this thought: ", source: "dot" },
  { cmd: "/brain", desc: "Brain stats", template: "Give me an overview of my brain — stats, top entities, recent thoughts.", source: "dot" },
  { cmd: "/email", desc: "Check email", template: "Check my email and summarise what's new.", source: "dot" },
  { cmd: "/calendar", desc: "Today's calendar", template: "What's on my calendar today?", source: "dot" },
  { cmd: "/clear", desc: "Clear conversation", template: null, source: "dot" },
] as const;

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

/* ── Chat row icons — brand-inspired geometric marks ─────────── */

const CHAT_ICONS = [
  "M2 16c4-4 8-8 16-10M6 18c3-3 6-6 12-8",
  "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM16 8a3 3 0 1 0 0 6",
  "M4 6h16M4 12h16M4 18h16",
  "M12 2l10 10-10 10L2 12z",
  "M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83",
  "M2 18l3-8 4 4 3-10 3 10 4-4 3 8H2z",
  "M13 2L3 14h9l-1 8 10-12h-9l1-8",
  "M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0M2 18c2-3 4-3 6 0s4 3 6 0 4-3 6 0",
];

/* ── DOT avatar ──────────────────────────────────────────────── */

function DotAvatar({ size = 44 }: { size?: number }) {
  return (
    <div
      className="rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    </div>
  );
}

/* ── Input bar ───────────────────────────────────────────────── */

interface SkillEntry {
  id: string;
  name: string;
  description: string;
  source: string;
}

interface InputBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement>;
  autoFocus?: boolean;
  streaming?: boolean;
  model: typeof MODELS[0];
  onModelChange: (m: typeof MODELS[0]) => void;
  onClear?: () => void;
  onSkillContent?: (content: string) => void;
  skills?: SkillEntry[];
}

function InputBar({
  value, onChange, onSubmit, placeholder, disabled, inputRef, autoFocus,
  streaming, model, onModelChange, onClear, onSkillContent, skills = [],
}: InputBarProps) {
  const [modelOpen, setModelOpen] = useState(false);
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");

  const filter = slashFilter.toLowerCase();

  const matchedBuiltin = SLASH_COMMANDS.filter((c) =>
    c.cmd.slice(1).startsWith(filter)
  );

  const matchedSkills = (Array.isArray(skills) ? skills : []).filter((s) =>
    !filter ||
    s.id.toLowerCase().includes(filter) ||
    s.name.toLowerCase().includes(filter) ||
    s.source.toLowerCase().includes(filter)
  );

  const hasResults = matchedBuiltin.length > 0 || matchedSkills.length > 0;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    onChange(v);
    if (v.startsWith("/") && !v.slice(1).includes(" ")) {
      setSlashFilter(v.slice(1));
      setSlashOpen(true);
    } else {
      setSlashOpen(false);
    }
  };

  const selectCmd = (cmd: { cmd: string; template: string | null; desc: string }) => {
    setSlashOpen(false);
    if (cmd.template === null) {
      onChange("");
      if (cmd.cmd === "/clear" && onClear) onClear();
    } else {
      onChange(cmd.template);
      setTimeout(() => inputRef?.current?.focus(), 10);
    }
  };

  const selectSkill = async (skill: SkillEntry) => {
    setSlashOpen(false);
    onChange(`Use the ${skill.name} skill`);
    // Fetch skill content to inject as system prompt
    try {
      const resp = await fetch(`${API_BASE}/api/skills/${skill.id}/content`);
      if (resp.ok) {
        const { content } = await resp.json();
        if (content && onSkillContent) onSkillContent(content);
      }
    } catch {}
    setTimeout(() => inputRef?.current?.focus(), 10);
  };

  const closeAll = () => {
    setTimeout(() => { setSlashOpen(false); setModelOpen(false); }, 160);
  };

  const sourceLabel: Record<string, string> = {
    superpowers: "Superpowers",
    local: "Local",
  };

  return (
    <div className="relative">
      {/* Slash command palette */}
      {slashOpen && hasResults && (
        <div className="absolute bottom-full mb-2 left-0 right-0 bg-[#18181e] border border-white/[0.1] rounded-xl overflow-hidden shadow-2xl shadow-black/70 z-50 max-h-[480px] overflow-y-auto">

          {/* Built-in DOT commands */}
          {matchedBuiltin.length > 0 && (
            <>
              {matchedSkills.length > 0 && (
                <div className="px-4 pt-2.5 pb-1">
                  <span className="text-white/20 text-[10px] uppercase tracking-wider font-medium">Commands</span>
                </div>
              )}
              {matchedBuiltin.map((cmd) => (
                <button
                  key={cmd.cmd}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); selectCmd(cmd); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.06] transition-colors text-left group"
                >
                  <span className="text-white/70 text-[13px] font-mono font-medium w-24 flex-shrink-0">{cmd.cmd}</span>
                  <span className="text-white/30 text-[12px] group-hover:text-white/50 transition-colors truncate">{cmd.desc}</span>
                </button>
              ))}
            </>
          )}

          {/* Skills */}
          {matchedSkills.length > 0 && (
            <>
              <div className="px-4 pt-2.5 pb-1 border-t border-white/[0.04]">
                <span className="text-white/20 text-[10px] uppercase tracking-wider font-medium">Skills</span>
              </div>
              {matchedSkills.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); selectSkill(skill); }}
                  className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-white/[0.06] transition-colors text-left group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white/70 text-[13px] font-medium">{skill.name}</span>
                      <span className="text-white/15 text-[10px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                        {sourceLabel[skill.source] ?? skill.source}
                      </span>
                    </div>
                    {skill.description && (
                      <p className="text-white/25 text-[11px] mt-0.5 line-clamp-1 group-hover:text-white/40 transition-colors">
                        {skill.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Model picker dropdown */}
      {modelOpen && (
        <div className="absolute bottom-full mb-2 right-0 bg-[#18181e] border border-white/[0.1] rounded-xl overflow-hidden shadow-2xl shadow-black/70 z-50 min-w-[140px]">
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); onModelChange(m); setModelOpen(false); }}
              className={`w-full flex items-center justify-between gap-4 px-4 py-2.5 hover:bg-white/[0.06] transition-colors ${
                model.id === m.id ? "text-white" : "text-white/40"
              }`}
            >
              <span className="text-[13px]">{m.label}</span>
              {model.id === m.id && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit}>
        <div className="bg-[#1a1a1f] rounded-2xl border border-white/[0.08] overflow-hidden">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleChange}
            placeholder={placeholder ?? "Ask DOT anything... or type / for commands"}
            disabled={disabled}
            autoFocus={autoFocus}
            onKeyDown={(e) => {
              if (e.key === "Escape") { setSlashOpen(false); setModelOpen(false); }
            }}
            onBlur={closeAll}
            className="w-full bg-transparent px-4 pt-4 pb-2 text-white/90 text-[14px] placeholder:text-white/20 focus:outline-none disabled:opacity-50"
          />
          <div className="flex items-center justify-between px-3 pb-3 pt-1">
            <label
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/30 hover:text-white/60 hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Attach file"
            >
              <input type="file" className="hidden" multiple accept="image/*,.pdf,.txt,.md,.csv" />
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setModelOpen((v) => !v); setSlashOpen(false); }}
                className="text-white/25 text-[11px] px-2 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center gap-1.5 hover:bg-white/[0.08] hover:text-white/50 transition-colors"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                {model.label}
              </button>
              <button
                type="submit"
                disabled={disabled || !value.trim()}
                className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-black disabled:opacity-20 hover:bg-white/90 transition-all flex-shrink-0"
              >
                {streaming ? (
                  <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   MAIN PAGE
   ════════════════════════════════════════════════════════════════ */

export default function DOTPage() {
  /* ── State ── */
  const [view, setView] = useState<"home" | "workspace">("home");
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [conversations, setConversations] = useState<ConversationMeta[]>([]);
  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [availableSkills, setAvailableSkills] = useState<SkillEntry[]>([]);
  const [skillSystemPrompt, setSkillSystemPrompt] = useState<string | undefined>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  /* ── Data ── */

  const loadConversations = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/chat/sessions`);
      const data = await resp.json();
      setConversations(data);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    }
  }, []);

  const loadSkills = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/skills`);
      const data = await resp.json();
      if (Array.isArray(data)) setAvailableSkills(data);
    } catch (err) {
      console.error("Failed to load skills:", err);
    }
  }, []);

  useEffect(() => { loadConversations(); loadSkills(); }, [loadConversations, loadSkills]);

  /* ── Actions ── */

  const enterProject = useCallback((name: string) => {
    setActiveProject(name);
    setView("workspace");
    setActiveChatId(null);
    setMessages([]);
    setConversationId(undefined);
    setSessionId(undefined);
  }, []);

  const quickChat = useCallback(() => {
    setActiveProject(null);
    setView("workspace");
    setActiveChatId(null);
    setMessages([]);
    setConversationId(undefined);
    setSessionId(undefined);
  }, []);

  const backToHome = useCallback(() => {
    setView("home");
    setActiveProject(null);
    setActiveChatId(null);
    setMessages([]);
    setConversationId(undefined);
    setSessionId(undefined);
    loadConversations();
  }, [loadConversations]);

  const newChat = useCallback(() => {
    setActiveChatId(null);
    setMessages([]);
    setConversationId(undefined);
    setSessionId(undefined);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const selectChat = useCallback(async (id: string) => {
    try {
      const resp = await fetch(`${API_BASE}/api/chat/sessions/${id}`);
      const conv = await resp.json();
      if (!conv?.messages) return;
      setMessages(conv.messages.map((m: { role: string; text: string; tools?: string[] }) => ({
        role: m.role === "user" ? "user" as const : "dot" as const,
        text: m.text,
        tools: m.tools,
      })));
      setConversationId(conv.id);
      setSessionId(conv.sessionId);
      setActiveChatId(id);
    } catch (err) {
      console.error("Failed to load conversation:", err);
    }
  }, []);

  const deleteConversation = useCallback(async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await fetch(`${API_BASE}/api/chat/sessions/${id}`, { method: "DELETE" });
      if (activeChatId === id) newChat();
      loadConversations();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  }, [activeChatId, newChat, loadConversations]);

  const saveToBrain = useCallback(async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await fetch(`${API_BASE}/api/chat/sessions/${id}/save`, { method: "POST" });
    } catch (err) {
      console.error("Failed to save:", err);
    }
  }, []);

  /* ── Send ── */

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;
    const prompt = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setStreaming(true);
    setMessages((prev) => [...prev, { role: "dot", text: "", tools: [] }]);

    try {
      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activeProject ? `[Project: ${activeProject}]\n\n${prompt}` : prompt,
          model: selectedModel.id,
          maxTurns: 10,
          mode: "create",
          resume: sessionId,
          conversationId,
          ...(skillSystemPrompt ? { systemPrompt: skillSystemPrompt } : {}),
        }),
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
            if (parsed.session_id) setSessionId(parsed.session_id);
            if (parsed.conversationId) {
              setConversationId(parsed.conversationId);
              setActiveChatId(parsed.conversationId);
            }
            if (parsed.text) {
              setMessages((prev) => {
                const u = [...prev]; const last = u[u.length - 1];
                if (last?.role === "dot") last.text += parsed.text;
                return u;
              });
            }
            if (parsed.name) {
              setMessages((prev) => {
                const u = [...prev]; const last = u[u.length - 1];
                if (last?.role === "dot") last.tools = [...(last.tools ?? []), parsed.name];
                return u;
              });
            }
          } catch {}
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const u = [...prev]; const last = u[u.length - 1];
        if (last?.role === "dot") last.text = `Error: ${(err as Error).message}`;
        return u;
      });
    } finally {
      setStreaming(false);
      setSkillSystemPrompt(undefined); // clear after use
      loadConversations();
    }
  };

  /* ════════════════════════════════════════════════════════════════
     WORKSPACE — two-panel: chat list left, main chat center
     ════════════════════════════════════════════════════════════════ */
  if (view === "workspace") {
    const projectColor = activeProject
      ? (PROJECTS.find((p) => p.name === activeProject)?.accent ?? "#8b7ec8")
      : "#8b7ec8";

    return (
      <div className="h-screen w-screen overflow-hidden flex" style={{ background: "#0a0a0c" }}>

        {/* ── Left panel: chat list ── */}
        <div className="w-[260px] flex-shrink-0 h-full flex flex-col border-r border-white/[0.06] bg-[#0e0e12]">

          {/* Header — back + new chat */}
          <div className="px-3 pt-4 pb-3">
            <div className="flex items-center gap-1.5">
              <button
                onClick={backToHome}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white/30 hover:text-white hover:bg-white/[0.06] transition-colors flex-shrink-0"
                title="Back"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              {activeProject && (
                <div
                  className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                  style={{ background: `${projectColor}30`, color: projectColor }}
                >
                  {PROJECTS.find((p) => p.name === activeProject)?.initials ?? "?"}
                </div>
              )}
              <button
                onClick={newChat}
                className="flex-1 flex items-center gap-2 px-2 py-1.5 rounded-lg text-white/40 text-[13px] hover:bg-white/[0.06] hover:text-white/70 transition-colors"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>New chat</span>
              </button>
            </div>
          </div>

          {/* Chat list */}
          <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
            {conversations.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-white/20 text-xs">No chats yet</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => selectChat(conv.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors group relative ${
                    activeChatId === conv.id
                      ? "bg-white/[0.08] text-white"
                      : "text-white/50 hover:bg-white/[0.04] hover:text-white/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="flex-shrink-0 opacity-30">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      <span className="text-[13px] truncate">{conv.title}</span>
                    </div>
                    <span className="text-[10px] text-white/20 flex-shrink-0">{timeAgo(conv.updatedAt)}</span>
                  </div>
                  {conv.preview && (
                    <p className="text-white/25 text-[11px] mt-0.5 truncate pl-[21px]">{conv.preview}</p>
                  )}
                  {/* Hover actions */}
                  <div className="absolute right-1.5 top-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span
                      onClick={(e) => saveToBrain(conv.id, e)}
                      className="p-1 rounded text-purple-300/50 hover:text-purple-300 hover:bg-purple-500/10 cursor-pointer"
                      title="Save to brain"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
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

          {/* Footer */}
          <div className="px-3 py-3 border-t border-white/[0.04]">
            <Link href="/" className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-white/25 text-xs hover:text-white/50 hover:bg-white/[0.04] transition-colors">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Back to Planet</span>
            </Link>
          </div>
        </div>

        {/* ── Center: main chat ── */}
        <div className="flex-1 flex flex-col min-w-0 relative" style={{ background: "linear-gradient(165deg, #0d0b10 0%, #0a0a0c 40%, #08080a 100%)" }}>

          {messages.length === 0 ? (
            /* ── Empty state ── */
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-xl w-full px-8">
                <h2 className="text-white text-[22px] font-bold mb-2">
                  {activeProject ? `What should we build in ${activeProject}?` : "What do you need?"}
                </h2>
                <p className="text-white/25 text-sm mb-6">
                  {activeProject
                    ? `DOT has full brain context for ${activeProject}.`
                    : "Search your brain, check email, run commands, or just think out loud."}
                </p>
                <InputBar
                  value={input}
                  onChange={setInput}
                  onSubmit={sendMessage}
                  placeholder={`Ask about ${activeProject ?? "anything"}... or type / for commands`}
                  inputRef={inputRef}
                  autoFocus
                  model={selectedModel}
                  onModelChange={setSelectedModel}
                  onClear={newChat}
                  onSkillContent={setSkillSystemPrompt}
                  skills={availableSkills}
                />
              </div>
            </div>
          ) : (
            /* ── Messages ── */
            <>
              {/* Chat header */}
              <div className="px-6 py-3 border-b border-white/[0.04] flex items-center gap-3">
                <span className="text-white text-sm font-medium truncate flex-1">
                  {conversations.find(c => c.id === activeChatId)?.title ?? "New chat"}
                </span>
                <button
                  onClick={() => setPreviewOpen((v) => !v)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                    previewOpen
                      ? "bg-white/[0.08] text-white/60"
                      : "text-white/25 hover:text-white/50 hover:bg-white/[0.06]"
                  }`}
                  title="Toggle preview"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="18" height="18" rx="2" /><line x1="15" y1="3" x2="15" y2="21" />
                  </svg>
                </button>
                {streaming && (
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                    <span className="text-white/25 text-xs">Thinking...</span>
                  </div>
                )}
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto pb-28">
                <div className="max-w-3xl mx-auto px-6 py-6 space-y-5">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "dot" && (
                        <div className="flex-shrink-0 mr-3 mt-1"><DotAvatar size={28} /></div>
                      )}
                      <div className={`max-w-[85%] ${msg.role === "user"
                        ? "bg-white/[0.06] rounded-2xl rounded-br-sm px-4 py-3 border border-white/[0.04]"
                        : "flex-1"}`}>
                        {msg.tools && msg.tools.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {msg.tools.map((t, j) => (
                              <span key={j} className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300/70 border border-purple-500/10">
                                {t.replace(/mcp__(nexus|nexus-write)__/, "")}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-white/80 text-[14px] whitespace-pre-wrap leading-relaxed">
                          {msg.text || (streaming && msg.role === "dot" ? "..." : "")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Input bar at bottom */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/95 to-transparent pt-10 pb-5 px-6">
                <div className="max-w-3xl mx-auto">
                  <InputBar
                    value={input}
                    onChange={setInput}
                    onSubmit={sendMessage}
                    placeholder="Ask for follow-up changes... or type / for commands"
                    disabled={streaming}
                    streaming={streaming}
                    inputRef={inputRef}
                    model={selectedModel}
                    onModelChange={setSelectedModel}
                    onClear={newChat}
                    skills={availableSkills}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Preview panel (right) ── */}
        {previewOpen && messages.length > 0 && (
          <div className="w-[280px] flex-shrink-0 h-full flex flex-col border-l border-white/[0.06] bg-[#0e0e12]">
            <div className="px-4 py-3 border-b border-white/[0.04] flex items-center justify-between">
              <span className="text-white/40 text-xs font-medium uppercase tracking-wider">Preview</span>
              <button
                onClick={() => setPreviewOpen(false)}
                className="w-6 h-6 rounded flex items-center justify-center text-white/20 hover:text-white/50 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {messages.filter(m => m.tools && m.tools.length > 0).length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 gap-2">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-white/15">
                    <rect x="3" y="3" width="18" height="18" rx="2" /><line x1="15" y1="3" x2="15" y2="21" />
                  </svg>
                  <p className="text-white/20 text-xs text-center">Artifacts will appear here</p>
                </div>
              ) : (
                messages
                  .filter(m => m.tools && m.tools.length > 0)
                  .flatMap((m, mi) => (m.tools ?? []).map((t, ti) => ({ tool: t, mi, ti })))
                  .map(({ tool, mi, ti }) => (
                    <div key={`${mi}-${ti}`} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.04] hover:bg-white/[0.06] transition-colors cursor-pointer">
                      <div className="w-6 h-6 rounded-lg bg-purple-500/15 flex items-center justify-center flex-shrink-0">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-300/70">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </div>
                      <span className="text-white/60 text-[11px] truncate">
                        {tool.replace(/mcp__(nexus|nexus-write)__/, "")}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </div>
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
        onClick={quickChat}
        className="fixed bottom-6 right-6 z-[90] w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-2xl shadow-black/40 hover:scale-105 active:scale-95 transition-transform"
        title="New chat"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">

        {/* Project folders — horizontal scroll */}
        <div className="pt-6 pb-5">
          <h2 className="text-white/30 text-[11px] font-medium uppercase tracking-widest mb-3 px-6">Projects</h2>
          <div className="flex gap-3 overflow-x-auto px-5 pb-1" style={{ scrollbarWidth: "none" }}>
            {PROJECTS.map((project) => {
              const chatCount = conversations.filter((c) =>
                c.title.toLowerCase().includes(project.name.toLowerCase())
              ).length;

              return (
                <button
                  key={project.name}
                  onClick={() => enterProject(project.name)}
                  className="flex-shrink-0 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
                >
                  {/* Folder tab */}
                  <div className="flex items-end">
                    <div
                      className="h-[18px] px-3 rounded-t-lg flex items-center"
                      style={{ background: `${project.accent}20` }}
                    >
                      <span className="text-[9px] font-bold tracking-wide" style={{ color: `${project.accent}90` }}>
                        {project.initials}
                      </span>
                    </div>
                    <div className="flex-1" />
                  </div>
                  {/* Folder body */}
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
            <h2 className="text-white/30 text-[11px] font-medium uppercase tracking-widest">Recent Chats</h2>
            {conversations.length > 0 && (
              <span className="text-white/15 text-[11px]">{conversations.length}</span>
            )}
          </div>

          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <DotAvatar size={40} />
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
                    onClick={() => { quickChat(); setTimeout(() => selectChat(conv.id), 50); }}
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
                      <p className="text-white/70 text-[13px] font-medium truncate group-hover:text-white/90 transition-colors">{conv.title}</p>
                      {conv.preview && (
                        <p className="text-white/25 text-[11px] truncate mt-0.5">{conv.preview}</p>
                      )}
                    </div>
                    <span className="text-white/20 text-[11px] flex-shrink-0 self-start mt-1">{timeAgo(conv.updatedAt)}</span>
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
