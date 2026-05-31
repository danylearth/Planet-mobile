"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface CanvasMissionMenuProps {
  title: string;
  onRename?: () => void;
  onDuplicate?: () => void;
  onShare?: () => void;
  onDelete?: () => void;
  onShowList?: () => void;
  onProjectFeed?: () => void;
}

export function CanvasMissionMenu({
  title,
  onRename,
  onDuplicate,
  onShare,
  onDelete,
  onShowList,
  onProjectFeed,
}: CanvasMissionMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const Item = ({
    icon,
    label,
    shortcut,
    href,
    onClick,
    disabled,
    danger,
  }: {
    icon: React.ReactNode;
    label: string;
    shortcut?: string;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
    danger?: boolean;
  }) => {
    const className = `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-[13px] transition-colors ${
      disabled
        ? "text-white/25 cursor-not-allowed"
        : danger
          ? "text-red-400 hover:bg-red-500/10"
          : "text-white/85 hover:bg-white/[0.06]"
    }`;
    const body = (
      <>
        <span className={`flex-shrink-0 ${disabled ? "opacity-40" : ""}`}>{icon}</span>
        <span className="flex-1">{label}</span>
        {shortcut && <span className="text-white/30 text-[11px] font-mono">{shortcut}</span>}
      </>
    );
    if (href && !disabled) {
      return (
        <Link href={href} onClick={() => setOpen(false)} className={className}>
          {body}
        </Link>
      );
    }
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          onClick?.();
          setOpen(false);
        }}
        className={className}
      >
        {body}
      </button>
    );
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors text-white"
      >
        {/* Scribble icon */}
        <svg width="22" height="22" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 22c2-3 4-7 7-7s4 6 6 6 5-9 8-9" />
        </svg>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/55">
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span className="text-sm font-semibold truncate max-w-[260px]">{title}</span>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-[280px] rounded-2xl bg-[#15151b]/95 backdrop-blur-xl border border-white/[0.08] shadow-2xl shadow-black/60 p-2 z-50">
          <Item
            href="/missions"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            }
            label="Back"
          />
          <Item
            onClick={onProjectFeed}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="15" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            }
            label="Project Feed View"
          />
          <div className="h-px bg-white/[0.06] my-1" />
          <Item
            disabled
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 7v6h6" />
                <path d="M3 13a9 9 0 1 0 3-7.7L3 8" />
              </svg>
            }
            label="Undo"
            shortcut="⌘Z"
          />
          <Item
            disabled
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 7v6h-6" />
                <path d="M21 13a9 9 0 1 1-3-7.7L21 8" />
              </svg>
            }
            label="Redo"
            shortcut="⇧⌘Z"
          />
          <div className="h-px bg-white/[0.06] my-1" />
          <Item
            onClick={onRename}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            }
            label="Rename"
          />
          <Item
            onClick={onDuplicate}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            }
            label="Duplicate"
          />
          <Item
            onClick={onShare}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
            label="Share"
          />
          <div className="h-px bg-white/[0.06] my-1" />
          <Item
            href="/missions"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="18" rx="1" />
                <rect x="14" y="3" width="7" height="11" rx="1" />
              </svg>
            }
            label="Show Projects List"
          />
          <Item
            danger
            onClick={onDelete}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18" />
                <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
            }
            label="Delete"
          />
        </div>
      )}
    </div>
  );
}
