"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  useCanvasChatStore,
  MODELS,
  type SkillEntry,
} from "@/lib/canvas-chat-store";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Slash commands ───────────────────────────────────────────── */

const SLASH_COMMANDS = [
  { cmd: "/search", desc: "Search your brain", template: "Search my brain for ", source: "dot" },
  { cmd: "/capture", desc: "Capture a thought", template: "Capture this thought: ", source: "dot" },
  { cmd: "/brain", desc: "Brain stats", template: "Give me an overview of my brain — stats, top entities, recent thoughts.", source: "dot" },
  { cmd: "/email", desc: "Check email", template: "Check my email and summarise what's new.", source: "dot" },
  { cmd: "/calendar", desc: "Today's calendar", template: "What's on my calendar today?", source: "dot" },
  { cmd: "/clear", desc: "Clear conversation", template: null, source: "dot" },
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

/* ── Component ────────────────────────────────────────────────── */

interface CanvasChatInputProps {
  onSend: (prompt: string) => void;
}

export function CanvasChatInput({ onSend }: CanvasChatInputProps) {
  const [input, setInput] = useState("");
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const {
    streaming,
    selectedModel,
    setSelectedModel,
    availableSkills,
    setSkillSystemPrompt,
    setAvailableSkills,
    clearCanvas,
  } = useCanvasChatStore();

  /* ── Load skills on mount ── */
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/skills`);
        const data = await resp.json();
        if (Array.isArray(data)) setAvailableSkills(data);
      } catch {}
    })();
  }, [setAvailableSkills]);

  /* ── Slash palette filtering ── */
  const filter = slashFilter.toLowerCase();

  const matchedBuiltin = SLASH_COMMANDS.filter((c) =>
    c.cmd.slice(1).startsWith(filter),
  );

  const matchedSkills = (Array.isArray(availableSkills) ? availableSkills : []).filter(
    (s) =>
      !filter ||
      s.id.toLowerCase().includes(filter) ||
      s.name.toLowerCase().includes(filter) ||
      s.source.toLowerCase().includes(filter),
  );

  const hasResults = matchedBuiltin.length > 0 || matchedSkills.length > 0;

  /* ── Handlers ── */

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const v = e.target.value;
      setInput(v);
      if (!expanded && v.length > 0) setExpanded(true);
      if (v.startsWith("/") && !v.slice(1).includes(" ")) {
        setSlashFilter(v.slice(1));
        setSlashOpen(true);
      } else {
        setSlashOpen(false);
      }
    },
    [expanded],
  );

  const selectCmd = useCallback(
    (cmd: { cmd: string; template: string | null }) => {
      setSlashOpen(false);
      if (cmd.template === null) {
        setInput("");
        if (cmd.cmd === "/clear") clearCanvas();
      } else {
        setInput(cmd.template);
        setExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 10);
      }
    },
    [clearCanvas],
  );

  const selectSkill = useCallback(
    async (skill: SkillEntry) => {
      setSlashOpen(false);
      setInput(`Use the ${skill.name} skill`);
      setExpanded(true);
      try {
        const resp = await fetch(`${API_BASE}/api/skills/${skill.id}/content`);
        if (resp.ok) {
          const { content } = await resp.json();
          if (content) setSkillSystemPrompt(content);
        }
      } catch {}
      setTimeout(() => inputRef.current?.focus(), 10);
    },
    [setSkillSystemPrompt],
  );

  const handleSubmit = useCallback(() => {
    if (!input.trim() || streaming) return;
    onSend(input.trim());
    setInput("");
    setExpanded(false);
  }, [input, streaming, onSend]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
      if (e.key === "Escape") {
        setSlashOpen(false);
        if (!input) setExpanded(false);
      }
    },
    [handleSubmit, input],
  );

  const handleClose = useCallback(() => {
    setInput("");
    setExpanded(false);
    setSlashOpen(false);
  }, []);

  const openSearch = useCallback(() => {
    setInput("/");
    setSlashFilter("");
    setSlashOpen(true);
    setExpanded(true);
    setTimeout(() => inputRef.current?.focus(), 10);
  }, []);

  return (
    <>
      {/* ════════════════════════════════════════════════════════════
         Floating chat bubble (center-bottom area)
         ════════════════════════════════════════════════════════════ */}
      <div className="fixed bottom-24 inset-x-0 z-50 flex justify-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-sm mx-4 relative">

          {/* ── Slash palette (above bubble) ── */}
          {slashOpen && hasResults && (
            <div className="absolute bottom-full mb-2 left-0 right-0 bg-[#1c1c22]/95 backdrop-blur-xl border border-white/[0.1] rounded-2xl overflow-hidden shadow-2xl shadow-black/70 z-50 max-h-[380px] overflow-y-auto">
              {/* Built-in commands */}
              {matchedBuiltin.length > 0 && (
                <>
                  {matchedSkills.length > 0 && (
                    <div className="px-4 pt-2.5 pb-1">
                      <span className="text-white/20 text-[10px] uppercase tracking-wider font-medium">
                        Commands
                      </span>
                    </div>
                  )}
                  {matchedBuiltin.map((cmd) => (
                    <button
                      key={cmd.cmd}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectCmd(cmd);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.06] transition-colors text-left group"
                    >
                      <span className="text-white/70 text-[13px] font-mono font-medium w-20 flex-shrink-0">
                        {cmd.cmd}
                      </span>
                      <span className="text-white/30 text-[12px] group-hover:text-white/50 transition-colors truncate">
                        {cmd.desc}
                      </span>
                    </button>
                  ))}
                </>
              )}

              {/* Skills */}
              {matchedSkills.length > 0 && (
                <>
                  <div className="px-4 pt-2.5 pb-1 border-t border-white/[0.04]">
                    <span className="text-white/20 text-[10px] uppercase tracking-wider font-medium">
                      Skills ({matchedSkills.length})
                    </span>
                  </div>
                  {matchedSkills.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectSkill(skill);
                      }}
                      className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-white/[0.06] transition-colors text-left group"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-white/70 text-[13px] font-medium">
                            {skill.name}
                          </span>
                          <span className="text-white/15 text-[10px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                            {SOURCE_LABELS[skill.source] ?? skill.source}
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

          {/* ── The bubble card ── */}
          <div className="bg-[#1c1c22]/90 backdrop-blur-2xl rounded-2xl border border-white/[0.1] shadow-2xl shadow-black/50 overflow-hidden">

            {/* Text area + close button */}
            <div className="relative px-4 pt-4 pb-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setExpanded(true)}
                placeholder="Ask anything..."
                disabled={streaming}
                rows={expanded ? 3 : 1}
                className="w-full bg-transparent text-white/90 text-[15px] placeholder:text-white/25 focus:outline-none disabled:opacity-50 resize-none leading-relaxed pr-8"
              />

              {/* X close button */}
              {expanded && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center text-white/30 hover:text-white/60 hover:bg-white/[0.08] transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            {/* Bottom row: Search chip + Go button */}
            <div className="flex items-center justify-between px-3 pb-3">
              <button
                type="button"
                onClick={openSearch}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.06] text-white/40 text-[12px] hover:bg-white/[0.1] hover:text-white/60 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                Search
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={streaming || !input.trim()}
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-black font-semibold text-[13px] disabled:opacity-20 hover:bg-white/90 transition-all flex-shrink-0 shadow-lg"
              >
                {streaming ? (
                  <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                ) : (
                  <span>Go</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
         Bottom mode bar (keyboard | voice | camera)
         ════════════════════════════════════════════════════════════ */}
      <div className="fixed bottom-0 inset-x-0 z-50 pointer-events-none">
        <div className="flex items-center justify-center gap-6 pb-6 pointer-events-auto">

          {/* Keyboard — text mode */}
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              setTimeout(() => inputRef.current?.focus(), 10);
            }}
            className="w-12 h-12 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.14] transition-all"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <circle cx="6" cy="8" r="0.5" fill="currentColor" />
              <circle cx="10" cy="8" r="0.5" fill="currentColor" />
              <circle cx="14" cy="8" r="0.5" fill="currentColor" />
              <circle cx="18" cy="8" r="0.5" fill="currentColor" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="6" y1="16" x2="18" y2="16" />
            </svg>
          </button>

          {/* Voice — yellow pill */}
          <button
            type="button"
            className="w-20 h-12 rounded-full bg-yellow-400 flex items-center justify-center hover:bg-yellow-300 active:scale-95 transition-all shadow-lg shadow-yellow-400/20"
            title="Voice input (coming soon)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
            </svg>
          </button>

          {/* Camera — visual input */}
          <button
            type="button"
            className="w-12 h-12 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/50 hover:text-white hover:bg-white/[0.14] transition-all"
            title="Visual input (coming soon)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="4" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
