"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";

const PROFILE_AVATAR =
  "https://images.unsplash.com/photo-1542327897-d73f4005b533?auto=format&fit=crop&w=200&q=80";

export type TopBarTab =
  | { label: string; href: string; active?: boolean; disabled?: boolean }
  | { label: string; onClick: () => void; active: boolean; disabled?: boolean };

interface TopBarProps {
  tabs?: TopBarTab[];
  centerSlot?: ReactNode;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  onNotificationsClick?: () => void;
  notificationsActive?: boolean;
}

const DEFAULT_TABS: TopBarTab[] = [
  { label: "People", href: "/brain/search?q=people" },
  { label: "Projects", href: "/brain/search?q=projects" },
  { label: "Missions", href: "/brain/search?q=missions" },
];

export function TopBar({ tabs = DEFAULT_TABS, centerSlot, leftSlot, rightSlot, onNotificationsClick, notificationsActive }: TopBarProps) {
  return (
    <nav className="flex items-center justify-between px-6 py-4 relative z-10">
      {leftSlot ?? (
      <div className="flex items-center gap-2 text-white">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span className="text-lg font-bold tracking-tight">Planet</span>
      </div>
      )}
      <div className="flex items-center gap-3">
        <Link
          href="/brain/search"
          className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-5 py-2.5 text-white/60 text-sm hover:bg-white/15 transition-colors"
          style={{ minWidth: 200 }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Start Search</span>
        </Link>
        {centerSlot ?? tabs.map((t) => {
          const base = "hidden md:block backdrop-blur-md rounded-full px-4 py-2 text-sm font-medium transition-colors";
          const stateClass = t.disabled
            ? "bg-white/[0.04] text-white/30 cursor-not-allowed"
            : t.active
              ? "bg-white text-black hover:bg-white/90"
              : "bg-white/10 text-white hover:bg-white/20";
          const className = `${base} ${stateClass}`;

          if ("href" in t) {
            if (t.disabled) {
              return <span key={t.label} className={className} aria-disabled="true">{t.label}</span>;
            }
            return <Link key={t.label} href={t.href} className={className}>{t.label}</Link>;
          }
          return (
            <button
              key={t.label}
              type="button"
              onClick={t.disabled ? undefined : t.onClick}
              disabled={t.disabled}
              className={className}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-4">
        {rightSlot}
        <Link
          href="/profile"
          className="w-9 h-9 rounded-full overflow-hidden border border-white/10 hover:border-white/30 transition-colors"
          aria-label="Profile"
        >
          <Image
            src={PROFILE_AVATAR}
            alt="Profile"
            width={36}
            height={36}
            className="w-full h-full object-cover"
          />
        </Link>
        <button type="button" onClick={onNotificationsClick} className={`${notificationsActive ? "text-white" : "text-white/60"} hover:text-white transition-colors relative`} aria-label="Notifications">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-purple-500 rounded-full" />
        </button>
      </div>
    </nav>
  );
}
