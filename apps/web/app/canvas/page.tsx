"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { canvasMock, missionsMock } from "@planet-earth/shared";
import { AppShell } from "@/components/AppShell";
import { TopBar } from "@/components/TopBar";
import { ProjectTabs } from "@/components/canvas/ProjectTabs";
import { useCanvasChatStore } from "@/lib/canvas-chat-store";
import { useWorkspaceStore } from "@/lib/workspace-store";

const CanvasView = dynamic(
  () => import("@/components/canvas/CanvasView").then((m) => m.CanvasView),
  { ssr: false }
);

export default function CanvasWorkspacePage() {
  const activeMissionId = useWorkspaceStore((s) => s.activeMissionId);
  const openMissionIds = useWorkspaceStore((s) => s.openMissionIds);
  // Try to find in mocks; for dynamically-created missions, still render canvas
  const mission = activeMissionId ? missionsMock.find((m) => m.id === activeMissionId) : null;
  const hasMission = !!activeMissionId;

  const dockView = useCanvasChatStore((s) => s.dockView);
  const setDockView = useCanvasChatStore((s) => s.setDockView);
  const teamActive = dockView === "team";

  return (
    <AppShell
      showSidebar={false}
      showCapture={false}
      bg="radial-gradient(ellipse 70% 55% at 50% 50%, #2a2a36 0%, #1c1c26 35%, #101019 70%, #07070b 100%)"
    >
      <div className="relative h-full w-full flex flex-col">
        {/* Tabs sit ABOVE the TopBar */}
        <div className="relative z-30">
          <ProjectTabs />
        </div>
        <div className="relative z-20">
          <TopBar
            tabs={[]}
            rightSlot={
              <button
                type="button"
                onClick={() => setDockView(teamActive ? "none" : "team")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  teamActive
                    ? "bg-white text-black border-white"
                    : "bg-white/[0.06] text-white border-white/10 hover:bg-white/[0.12]"
                }`}
                title="Team chat"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                Team Chat
              </button>
            }
          />
        </div>
        <div className="relative flex-1">
          {hasMission ? (
            <CanvasView canvas={mission ? canvasMock : { id: activeMissionId!, missionId: activeMissionId!, nodes: [], edges: [], deadlineAt: "", budgetRemaining: 0, budgetCurrency: "USD" }} />
          ) : (
            <EmptyWorkspace hasTabs={openMissionIds.length > 0} />
          )}
        </div>
      </div>
    </AppShell>
  );
}

function EmptyWorkspace({ hasTabs }: { hasTabs: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        <div className="text-white/30 text-5xl mb-4">✦</div>
        <h2 className="text-white text-xl font-semibold mb-2">
          {hasTabs ? "No mission selected" : "No missions open"}
        </h2>
        <p className="text-white/45 text-sm leading-relaxed mb-6">
          {hasTabs
            ? "Pick a tab above to get back to work."
            : "Start a new mission, or open one from your missions list."}
        </p>
        {!hasTabs && (
          <Link
            href="/missions"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90"
          >
            Browse missions
          </Link>
        )}
      </div>
    </div>
  );
}
