"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaceStore } from "@/lib/workspace-store";

/**
 * Deep-link entry for a specific mission's canvas.
 * Adds the mission to the workspace tabs and redirects to /canvas.
 */
export function MissionCanvasRedirectClient({ id }: { id: string }) {
  const router = useRouter();
  const openMission = useWorkspaceStore((s) => s.openMission);

  useEffect(() => {
    if (!id) return;
    openMission(id);
    router.replace("/canvas");
  }, [id, openMission, router]);

  return (
    <div className="h-screen w-screen flex items-center justify-center text-white/40 text-sm bg-[#08080d]">
      Opening mission…
    </div>
  );
}
