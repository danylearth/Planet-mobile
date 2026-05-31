"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { teamMembersMock } from "@planet-earth/shared";

export function NodeContextMenu() {
  const {
    contextMenu,
    closeContextMenu,
    removeNode,
    updateNodeData,
    addNode,
    nodes,
    setSelectedNodeIds,
  } = useMissionCanvasStore();

  const menuRef = useRef<HTMLDivElement>(null);
  const [showAssignPicker, setShowAssignPicker] = useState(false);

  // Close on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as HTMLElement)) {
        closeContextMenu();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeContextMenu();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [closeContextMenu]);

  if (!contextMenu) return null;

  const node = nodes.find((n) => n.id === contextMenu.nodeId);
  if (!node) return null;

  const handleDelete = () => {
    removeNode(contextMenu.nodeId);
    closeContextMenu();
  };

  const handleDuplicate = () => {
    addNode(
      (node.type ?? "widget") as any,
      { x: node.position.x + 40, y: node.position.y + 40 },
      { ...node.data },
    );
    closeContextMenu();
  };

  const handleAssign = (member: typeof teamMembersMock[number]) => {
    updateNodeData(contextMenu.nodeId, {
      assigneeId: member.id,
      assigneeName: member.displayName,
      assigneeAvatarUrl: member.avatarUrl,
    });
    setShowAssignPicker(false);
    closeContextMenu();
  };

  const handleUnassign = () => {
    updateNodeData(contextMenu.nodeId, {
      assigneeId: undefined,
      assigneeName: undefined,
      assigneeAvatarUrl: undefined,
    });
    setShowAssignPicker(false);
    closeContextMenu();
  };

  const handleOpenInChat = () => {
    setSelectedNodeIds([contextMenu.nodeId]);
    closeContextMenu();
  };

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-52 rounded-xl bg-[#1c1c22]/95 backdrop-blur-xl border border-white/[0.1] shadow-2xl shadow-black/60 overflow-hidden py-1"
      style={{ left: contextMenu.x, top: contextMenu.y }}
    >
      {showAssignPicker ? (
        <>
          <div className="px-3 py-1.5 border-b border-white/[0.06]">
            <p className="text-white/30 text-[10px] uppercase tracking-wider font-medium">
              Assign to
            </p>
          </div>
          {teamMembersMock.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => handleAssign(member)}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.06] text-left"
            >
              <img
                src={member.avatarUrl}
                alt={member.displayName}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="text-white/85 text-[13px]">{member.displayName}</span>
              {member.isOnline && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          ))}
          {node.data.assigneeId && (
            <button
              type="button"
              onClick={handleUnassign}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.06] text-left border-t border-white/[0.06]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/40">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span className="text-white/50 text-[13px]">Unassign</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAssignPicker(false)}
            className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.06] text-left border-t border-white/[0.06]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/40">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="text-white/50 text-[13px]">Back</span>
          </button>
        </>
      ) : (
        <>
          <MenuItem
            icon={<EditIcon />}
            label="Open in chat"
            onClick={handleOpenInChat}
          />
          <MenuItem
            icon={<UserIcon />}
            label="Assign"
            onClick={() => setShowAssignPicker(true)}
          />
          <MenuItem
            icon={<CopyIcon />}
            label="Duplicate"
            onClick={handleDuplicate}
          />
          <div className="my-1 border-t border-white/[0.06]" />
          <MenuItem
            icon={<TrashIcon />}
            label="Delete"
            onClick={handleDelete}
            danger
          />
        </>
      )}
    </div>
  );
}

/* ── Menu item ────────────────────────────────────────────────── */

function MenuItem({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-white/[0.06] ${
        danger ? "text-red-400/80 hover:text-red-400" : "text-white/75"
      }`}
    >
      {icon}
      <span className="text-[13px]">{label}</span>
    </button>
  );
}

/* ── Icons ─────────────────────────────────────────────────────── */

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18" />
      <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}
