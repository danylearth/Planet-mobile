"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/* ── Icons ───────────────────────────────────────────────────────── */

const HomeIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const SearchIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const GraphIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <circle cx="6" cy="6" r="3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="18" r="3" />
    <line x1="8.5" y1="7.5" x2="15.5" y2="16.5" /><line x1="15.5" y1="7.5" x2="8.5" y2="16.5" />
  </svg>
);

const ChatIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const PeersIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const MissionsIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const ProfileIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
);

const PlusIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const CanvasIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <rect x="3" y="5" width="6" height="6" rx="1.5" />
    <rect x="15" y="13" width="6" height="6" rx="1.5" />
    <rect x="3" y="15" width="6" height="4" rx="1.5" />
    <path d="M9 8h4a2 2 0 0 1 2 2v6" />
  </svg>
);

const TimeIcon = ({ active }: { active?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "2" : "1.5"}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15 14" />
  </svg>
);

/* ── Nav items ───────────────────────────────────────────────────── */

const navItems = [
  { href: "/", label: "Home", icon: HomeIcon, match: (p: string) => p === "/" },
  { href: "/brain/search", label: "Search", icon: SearchIcon, match: (p: string) => p.startsWith("/brain/search") || p.startsWith("/brain/entity") },
  { href: "/brain/search?view=graph", label: "Graph", icon: GraphIcon, match: (p: string) => p === "/brain/graph" },
  { href: "/dot", label: "DOT", icon: ChatIcon, match: (p: string) => p === "/dot" },
  { href: "/missions", label: "Missions", icon: MissionsIcon, match: (p: string) => p.startsWith("/missions") && !p.includes("/canvas") },
  { href: "/time", label: "Time", icon: TimeIcon, match: (p: string) => p.startsWith("/time") },
  { href: "/missions/m1/canvas", label: "Canvas", icon: CanvasIcon, match: (p: string) => p.includes("/canvas") },
  { href: "/federation", label: "Peers", icon: PeersIcon, match: (p: string) => p.startsWith("/federation") },
  { href: "/profile", label: "Profile", icon: ProfileIcon, match: (p: string) => p === "/profile" },
];

/* ── Component ───────────────────────────────────────────────────── */

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-4 top-1/2 -translate-y-1/2 z-[80] flex flex-col items-center gap-1">
      <div className="bg-black/40 backdrop-blur-2xl rounded-2xl p-2 flex flex-col gap-0.5 border border-white/[0.08] shadow-2xl shadow-black/40">
        {navItems.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                active
                  ? "bg-white text-black shadow-lg"
                  : "text-white/40 hover:text-white hover:bg-white/[0.08]"
              }`}
              title={item.label}
            >
              <item.icon active={active} />
            </Link>
          );
        })}
      </div>

    </aside>
  );
}
