"use client";

import dynamic from "next/dynamic";
import { canvasMock } from "@planet-earth/shared";
import { AppShell } from "@/components/AppShell";
import { TopBar } from "@/components/TopBar";

const CanvasView = dynamic(
  () => import("@/components/canvas/CanvasView").then((m) => m.CanvasView),
  { ssr: false }
);

export default function CanvasPage() {
  return (
    <AppShell bg="radial-gradient(ellipse 70% 55% at 50% 50%, #2a2a36 0%, #1c1c26 35%, #101019 70%, #07070b 100%)">
      <div className="relative h-full w-full flex flex-col">
        <div className="relative z-20">
          <TopBar />
        </div>
        <div className="relative flex-1">
          <CanvasView canvas={canvasMock} />
        </div>
      </div>
      <button
        className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-white/10 backdrop-blur border border-white/15 text-white flex items-center justify-center hover:bg-white/15"
        title="Voice (coming soon)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="9" y="3" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <line x1="12" y1="18" x2="12" y2="22" />
        </svg>
      </button>
    </AppShell>
  );
}
