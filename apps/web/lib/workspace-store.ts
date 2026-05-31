"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Workspace-level state.
 *
 * Tracks which missions are currently open as tabs and which one is active.
 * Mission data itself lives elsewhere (mocks today, server later) — this
 * store only owns the tab list and ordering. Persisted to sessionStorage so
 * tab state survives a reload but doesn't leak across browser sessions.
 */
export interface WorkspaceState {
  openMissionIds: string[];
  activeMissionId: string | null;

  /** Add a mission to the tab strip and activate it. No-op if already open. */
  openMission: (id: string) => void;
  /** Remove a mission tab. If it was active, activate the previous tab. */
  closeMission: (id: string) => void;
  /** Just set the active tab (mission must already be open). */
  setActive: (id: string) => void;
  /** Reorder tabs (drag-and-drop later). */
  reorderTabs: (ids: string[]) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      openMissionIds: [],
      activeMissionId: null,

      openMission: (id) => {
        const { openMissionIds } = get();
        if (openMissionIds.includes(id)) {
          set({ activeMissionId: id });
          return;
        }
        set({
          openMissionIds: [...openMissionIds, id],
          activeMissionId: id,
        });
      },

      closeMission: (id) => {
        const { openMissionIds, activeMissionId } = get();
        const idx = openMissionIds.indexOf(id);
        if (idx === -1) return;
        const next = openMissionIds.filter((mid) => mid !== id);
        let nextActive = activeMissionId;
        if (activeMissionId === id) {
          // Activate the previous tab, or the next one if closing the first
          nextActive = next[idx - 1] ?? next[0] ?? null;
        }
        set({ openMissionIds: next, activeMissionId: nextActive });
      },

      setActive: (id) => {
        if (!get().openMissionIds.includes(id)) return;
        set({ activeMissionId: id });
      },

      reorderTabs: (ids) => set({ openMissionIds: ids }),
    }),
    {
      name: "planet-workspace",
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
