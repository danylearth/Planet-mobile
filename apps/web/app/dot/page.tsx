"use client";

import { useState, useRef, useEffect } from "react";
import { AppShell } from "@/components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface Message {
  role: "user" | "dot";
  text: string;
  tools?: string[];
}

export default function DOTPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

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
        body: JSON.stringify({ prompt, maxTurns: 10, mode: "create", resume: sessionId }),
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
    }
  };

  return (
    <AppShell showCapture={false}>
      <div className="h-full flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.04]">
          <h1 className="text-white text-xl font-bold">DOT</h1>
          <p className="text-white/30 text-xs mt-0.5">Dynamic Objective Tracker</p>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-sm">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center mx-auto mb-4 border border-purple-500/10">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(168,130,255,0.6)" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                </div>
                <p className="text-white/40 text-sm">Ask DOT anything about your brain.</p>
                <p className="text-white/20 text-xs mt-2">Search thoughts, capture new ones, explore your knowledge.</p>
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] ${msg.role === "user"
                ? "bg-white/[0.1] rounded-2xl rounded-br-md px-4 py-3"
                : "bg-white/[0.04] rounded-2xl rounded-bl-md px-4 py-3 border border-white/[0.04]"}`}>
                {msg.tools && msg.tools.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {msg.tools.map((t, j) => (
                      <span key={j} className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300/80 border border-purple-500/10">
                        {t.replace(/mcp__nexus(__|-write__)/, "")}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-white/80 text-sm whitespace-pre-wrap leading-relaxed">{msg.text || (streaming && msg.role === "dot" ? "..." : "")}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={sendMessage} className="px-6 py-4 border-t border-white/[0.04]">
          <div className="flex gap-3">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask DOT..."
              disabled={streaming} className="flex-1 bg-white/[0.06] rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20 border border-white/[0.04] disabled:opacity-50" />
            <button type="submit" disabled={streaming || !input.trim()}
              className="px-5 py-3 bg-white text-black font-medium rounded-xl text-sm disabled:opacity-30 hover:bg-white/90 transition-colors">
              {streaming ? "..." : "Send"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
