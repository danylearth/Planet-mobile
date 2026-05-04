"use client";

import { useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface ConversationMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  preview: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  conversations: ConversationMeta[];
  activeId?: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRefresh: () => void;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ConversationSidebar({
  open,
  onClose,
  conversations,
  activeId,
  onSelect,
  onNew,
  onRefresh,
}: Props) {
  const [saving, setSaving] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleSaveToBrain = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSaving(id);
    try {
      await fetch(`${API_BASE}/api/chat/sessions/${id}/save`, { method: "POST" });
      onRefresh();
    } catch (err) {
      console.error("Failed to save to brain:", err);
    } finally {
      setSaving(null);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleting(id);
    try {
      await fetch(`${API_BASE}/api/chat/sessions/${id}`, { method: "DELETE" });
      onRefresh();
    } catch (err) {
      console.error("Failed to delete:", err);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-[90] bg-black/30 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Slide-over panel */}
      <div
        className={`fixed top-0 right-0 z-[95] h-full w-[360px] max-w-[85vw] bg-[#111113]/95 backdrop-blur-2xl border-l border-white/[0.06] shadow-2xl transform transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <h2 className="text-white text-sm font-semibold">Conversations</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={onNew}
              className="px-3 py-1.5 text-xs font-medium bg-white text-black rounded-full hover:bg-white/90 transition-colors"
            >
              + New
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Conversation list */}
        <div className="overflow-y-auto h-[calc(100%-60px)] py-2">
          {conversations.length === 0 && (
            <div className="flex items-center justify-center h-40">
              <p className="text-white/25 text-sm">No conversations yet</p>
            </div>
          )}

          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              className={`mx-2 mb-1 px-4 py-3 rounded-xl cursor-pointer transition-all group ${
                conv.id === activeId
                  ? "bg-white/[0.08] border border-white/[0.08]"
                  : "hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-white/80 text-sm font-medium leading-tight line-clamp-1 flex-1">
                  {conv.title}
                </h3>
                <span className="text-white/20 text-[10px] whitespace-nowrap mt-0.5">
                  {timeAgo(conv.updatedAt)}
                </span>
              </div>

              {conv.preview && (
                <p className="text-white/30 text-xs mt-1 line-clamp-2 leading-relaxed">
                  {conv.preview}
                </p>
              )}

              <div className="flex items-center justify-between mt-2">
                <span className="text-white/15 text-[10px]">
                  {conv.messageCount} messages
                </span>

                {/* Actions — visible on hover */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleSaveToBrain(conv.id, e)}
                    disabled={saving === conv.id}
                    className="px-2 py-0.5 text-[10px] rounded-full bg-purple-500/15 text-purple-300/80 border border-purple-500/10 hover:bg-purple-500/25 transition-colors disabled:opacity-50"
                    title="Save to brain"
                  >
                    {saving === conv.id ? "..." : "Save to brain"}
                  </button>
                  <button
                    onClick={(e) => handleDelete(conv.id, e)}
                    disabled={deleting === conv.id}
                    className="px-2 py-0.5 text-[10px] rounded-full bg-red-500/10 text-red-400/60 border border-red-500/10 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    title="Delete"
                  >
                    {deleting === conv.id ? "..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
