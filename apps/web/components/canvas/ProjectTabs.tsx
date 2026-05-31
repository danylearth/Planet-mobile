"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { missionsMock } from "@planet-earth/shared";
import { useWorkspaceStore } from "@/lib/workspace-store";
import { MissionKickoffOverlay } from "./MissionKickoffOverlay";

/**
 * Top-of-page tab strip — one tab per open mission.
 *
 * Mounts on the canvas workspace. Reads the open-tabs list from
 * `useWorkspaceStore` and the mission display data from `missionsMock`
 * (will become server data later).
 */
export function ProjectTabs() {
  const router = useRouter();
  const openMissionIds = useWorkspaceStore((s) => s.openMissionIds);
  const activeMissionId = useWorkspaceStore((s) => s.activeMissionId);
  const openMission = useWorkspaceStore((s) => s.openMission);
  const closeMission = useWorkspaceStore((s) => s.closeMission);
  const setActive = useWorkspaceStore((s) => s.setActive);

  const [kickoffOpen, setKickoffOpen] = useState(false);

  const onNew = () => {
    setKickoffOpen(true);
  };

  return (
    <div className="flex items-end gap-1 px-3 pt-2 bg-transparent select-none">
      {openMissionIds.map((id) => {
        const mission = missionsMock.find((m) => m.id === id);
        const title = mission?.title ?? "Untitled";
        const isActive = id === activeMissionId;
        return (
          <div
            key={id}
            onClick={() => setActive(id)}
            className={`group relative flex items-center gap-2 px-3.5 py-2 rounded-t-xl cursor-pointer transition-colors max-w-[200px] ${
              isActive
                ? "bg-[#1a1a1f] text-white border-x border-t border-white/10"
                : "bg-white/[0.03] text-white/55 hover:text-white hover:bg-white/[0.07]"
            }`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="flex-shrink-0 opacity-80"
            >
              <path d="M5 22c2-3 4-7 7-7s4 6 6 6 5-9 8-9" />
            </svg>
            <span className="text-[13px] font-medium truncate">{title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeMission(id);
              }}
              className="w-5 h-5 rounded-md flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
              aria-label="Close tab"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={onNew}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-white/45 hover:text-white hover:bg-white/[0.06] mb-0.5"
        title="New mission"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      <MissionKickoffOverlay
        open={kickoffOpen}
        onClose={() => setKickoffOpen(false)}
      />
    </div>
  );
}
