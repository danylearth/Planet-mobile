"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface Task {
  title: string;
  date: string;
  topics: string[];
  content: string;
}

function parseTasks(text: string): Task[] {
  const blocks = text.split(/\d+\.\s*\[/);
  const tasks: Task[] = [];
  for (const block of blocks) {
    if (!block.trim()) continue;
    const lines = block.split("\n").filter((l) => l.trim());
    const topicsMatch = block.match(/\(([^)]+)\)/);
    const dateMatch = block.match(/\d+\/\d+\/\d{4}/);
    let title = "";
    for (const line of lines) {
      const cleaned = line.replace(/^[^\]]*\]\s*/, "").replace(/\([^)]*\)\s*\[[^\]]*\]/, "").trim();
      if (cleaned.length > 5) {
        title = cleaned.replace(/^[#\s]+/, "").slice(0, 120);
        break;
      }
    }
    if (!title) continue;
    tasks.push({
      title,
      date: dateMatch?.[0] ?? "",
      topics: topicsMatch?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [],
      content: lines.slice(1).filter((l) => !l.match(/^(id:|People:)/)).join(" ").trim().slice(0, 200),
    });
  }
  return tasks;
}

export default function MissionsPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const resp = await fetch(`${API_BASE}/api/brain/list?type=task&limit=20`);
        const data = await resp.json();
        if (data.text) setTasks(parseTasks(data.text));
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  return (
    <AppShell>
      <div className="h-full flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.04]">
          <h1 className="text-white text-xl font-bold">Missions</h1>
          <p className="text-white/30 text-xs mt-0.5">{loading ? "Loading..." : `${tasks.length} tasks from your brain`}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          {tasks.length === 0 && !loading && (
            <div className="text-center py-20">
              <div className="w-14 h-14 rounded-full bg-white/[0.04] flex items-center justify-center mx-auto mb-4 border border-white/[0.04]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <p className="text-white/40 text-sm">No tasks captured yet.</p>
              <p className="text-white/20 text-xs mt-2">Capture tasks via DOT or the + button.</p>
            </div>
          )}

          {tasks.map((task, i) => (
            <div key={i} className="bg-white/[0.04] rounded-2xl p-4 border border-white/[0.04] hover:border-white/[0.08] transition-all group">
              <div className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-md border border-white/20 flex items-center justify-center shrink-0 group-hover:border-white/40 transition-colors">
                  <div className="w-2 h-2 rounded-sm bg-transparent" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white text-sm font-medium leading-snug line-clamp-2">{task.title}</h3>
                  {task.content && (
                    <p className="text-white/25 text-xs mt-1 line-clamp-1">{task.content}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    {task.date && <span className="text-white/20 text-[11px]">{task.date}</span>}
                    {task.topics.slice(0, 2).map((t) => (
                      <span key={t} className="bg-white/[0.04] text-white/25 text-[10px] px-2 py-0.5 rounded-full">{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
