"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface BrainStats {
  totalThoughts: number;
  dateRange: { from: string; to: string };
  types: Record<string, number>;
  visibility: Record<string, number>;
  topTopics: Array<{ name: string; count: number }>;
  topPeople: Array<{ name: string; count: number }>;
}

interface BrainContextValue {
  apiBase: string;
  stats: BrainStats | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const BrainContext = createContext<BrainContextValue>({
  apiBase: API_BASE,
  stats: null,
  loading: true,
  error: null,
  refresh: async () => {},
});

export function BrainProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<BrainStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const resp = await fetch(`${API_BASE}/api/brain/stats`);
      if (!resp.ok) throw new Error(`Failed to fetch stats: ${resp.status}`);
      const data = await resp.json();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to brain");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <BrainContext.Provider value={{ apiBase: API_BASE, stats, loading, error, refresh }}>
      {children}
    </BrainContext.Provider>
  );
}

export function useBrain() {
  return useContext(BrainContext);
}

// ── API helpers ─────────────────────────────────────────────────

export async function brainSearch(query: string, limit = 10): Promise<string> {
  const resp = await fetch(
    `${API_BASE}/api/brain/search?q=${encodeURIComponent(query)}&limit=${limit}`,
  );
  if (!resp.ok) throw new Error(`Search failed: ${resp.status}`);
  const data = await resp.json();
  return data.text;
}

export async function brainList(opts?: {
  limit?: number;
  type?: string;
  topic?: string;
  person?: string;
  days?: number;
}): Promise<string> {
  const params = new URLSearchParams();
  if (opts?.limit) params.set("limit", String(opts.limit));
  if (opts?.type) params.set("type", opts.type);
  if (opts?.topic) params.set("topic", opts.topic);
  if (opts?.person) params.set("person", opts.person);
  if (opts?.days) params.set("days", String(opts.days));

  const resp = await fetch(`${API_BASE}/api/brain/list?${params}`);
  if (!resp.ok) throw new Error(`List failed: ${resp.status}`);
  const data = await resp.json();
  return data.text;
}

export async function brainCapture(
  content: string,
  visibility: "private" | "shared" = "private",
): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/brain/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, visibility }),
  });
  if (!resp.ok) throw new Error(`Capture failed: ${resp.status}`);
}
