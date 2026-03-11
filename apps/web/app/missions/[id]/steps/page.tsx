"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMission } from "@planet-earth/shared";

export default function MissionStepsPage() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const { mission, steps, isLoading } = useMission(id ?? null);

  if (!id || isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-6">
        <Link href={`/missions/${id}`} className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        <h1 className="text-white text-2xl font-bold mt-4">Steps</h1>
        <p className="text-muted text-sm">{mission?.title}</p>
      </div>
      <div className="px-6 pb-24 space-y-6">
        {steps.map((step, i) => (
          <div key={step.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  step.completed ? "bg-accent text-black" : "bg-white/20 text-white"
                }`}
              >
                {String(step.order).padStart(2, "0")}
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`w-0.5 flex-1 min-h-[24px] mt-1 ${
                    step.completed ? "bg-accent" : "bg-white/20"
                  }`}
                />
              )}
            </div>
            <div className="flex-1 pb-6">
              <h3 className="text-white font-bold text-lg">{step.title}</h3>
              {step.meetingContext && (
                <p className="text-muted text-sm mt-2">
                  {step.meetingContext.time} · $
                  {step.meetingContext.costUsd.toLocaleString()}
                </p>
              )}
              <ul className="mt-2 space-y-1">
                {step.subTasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded shrink-0 ${
                        t.completed ? "bg-accent" : "border border-white/40"
                      }`}
                    />
                    <span
                      className={`text-sm ${t.completed ? "text-muted" : "text-white"}`}
                    >
                      {t.title}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
