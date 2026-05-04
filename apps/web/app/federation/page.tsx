"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface Peer { name: string; mcpUrl: string; foreignKey?: string; }

export default function FederationPage() {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newKey, setNewKey] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api/federation/peers`)
      .then((r) => r.json())
      .then((d) => setPeers(Array.isArray(d) ? d : d.peers ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) return;
    try {
      await fetch(`${API_BASE}/api/federation/peers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, mcpUrl: newUrl, foreignKey: newKey || undefined }),
      });
      setNewName(""); setNewUrl(""); setNewKey(""); setAddOpen(false);
      const r = await fetch(`${API_BASE}/api/federation/peers`);
      const d = await r.json();
      setPeers(Array.isArray(d) ? d : d.peers ?? []);
    } catch (err) { console.error(err); }
  };

  return (
    <AppShell>
      <div className="h-full flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.04] flex items-center justify-between">
          <div>
            <h1 className="text-white text-xl font-bold">Peers</h1>
            <p className="text-white/30 text-xs mt-0.5">Federated brain connections</p>
          </div>
          <button onClick={() => setAddOpen(true)}
            className="px-4 py-2 bg-white/[0.08] rounded-full text-white text-xs hover:bg-white/[0.15] transition-colors border border-white/[0.06]">
            + Add Peer
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {loading ? (
            <p className="text-white/20 text-sm text-center py-20">Loading...</p>
          ) : peers.length === 0 ? (
            <div className="text-center py-20 max-w-sm mx-auto">
              <div className="w-16 h-16 rounded-full bg-white/[0.04] flex items-center justify-center mx-auto mb-4 border border-white/[0.04]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <p className="text-white/40 text-sm font-medium">No peers connected</p>
              <p className="text-white/20 text-xs mt-2">Federation lets you search across other people's shared knowledge. Add a peer to get started.</p>
              <button onClick={() => setAddOpen(true)}
                className="mt-4 px-5 py-2 bg-white text-black font-medium rounded-full text-sm hover:bg-white/90 transition-colors">
                Add your first peer
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {peers.map((peer, i) => (
                <div key={i} className="bg-white/[0.04] rounded-2xl p-4 border border-white/[0.04] flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center text-white font-bold text-sm border border-white/[0.06]">
                    {peer.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm">{peer.name}</p>
                    <p className="text-white/20 text-xs truncate">{peer.mcpUrl}</p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-green-500" title="Connected" />
                </div>
              ))}
            </div>
          )}
        </div>

        {addOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) setAddOpen(false); }}>
            <form onSubmit={handleAdd} className="bg-[#141420]/95 backdrop-blur-2xl rounded-2xl p-6 w-[440px] max-w-[90vw] border border-white/[0.06]">
              <h2 className="text-white text-lg font-semibold mb-4">Add Peer</h2>
              <div className="space-y-3">
                <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name (e.g. Joe)"
                  className="w-full bg-white/[0.04] rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20 border border-white/[0.06]" />
                <input type="text" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="MCP URL"
                  className="w-full bg-white/[0.04] rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20 border border-white/[0.06]" />
                <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="Foreign key (optional)"
                  className="w-full bg-white/[0.04] rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20 border border-white/[0.06]" />
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-white/40 text-sm hover:text-white">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-white text-black font-medium rounded-full text-sm hover:bg-white/90">Add</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
