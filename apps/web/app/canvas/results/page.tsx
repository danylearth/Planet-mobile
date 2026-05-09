"use client";

import { useRouter } from "next/navigation";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { ResultSelector } from "@/components/canvas/ResultSelector";

export default function ResultsReviewPage() {
  const router = useRouter();
  const getAllResults = useMissionCanvasStore((s) => s.getAllResults);
  const setResultDecision = useMissionCanvasStore((s) => s.setResultDecision);

  const allResults = getAllResults();

  return (
    <div className="h-screen w-screen bg-[#08080d]">
      <ResultSelector
        items={allResults}
        onDecision={setResultDecision}
        onClose={() => router.push("/canvas")}
      />
    </div>
  );
}
