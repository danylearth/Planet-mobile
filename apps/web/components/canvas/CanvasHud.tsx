"use client";

import { useEffect, useState } from "react";

interface CanvasHudProps {
  deadlineAt: string;
  budgetRemaining: number;
  budgetCurrency: string;
}

function formatCountdown(iso: string): string {
  const end = new Date(iso).getTime();
  const now = Date.now();
  const d = Math.max(0, end - now);
  const h = Math.floor(d / 3600000);
  const m = Math.floor((d % 3600000) / 60000);
  const s = Math.floor((d % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CanvasHud({ deadlineAt, budgetRemaining, budgetCurrency }: CanvasHudProps) {
  const [time, setTime] = useState(() => formatCountdown(deadlineAt));

  useEffect(() => {
    const id = setInterval(() => setTime(formatCountdown(deadlineAt)), 1000);
    return () => clearInterval(id);
  }, [deadlineAt]);

  const formattedBudget = budgetRemaining.toLocaleString("en-US");

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex items-end justify-center">
      <div className="flex items-end gap-8 px-8 py-2">
        <div className="flex flex-col items-center">
          <span className="text-[#FFD700] text-sm font-bold tracking-wide">Dedline</span>
          <span className="text-white font-mono text-4xl font-bold tabular-nums tracking-tight mt-1">
            {time}
          </span>
        </div>
        <div className="flex items-end gap-3 pb-1">
          <div className="flex flex-col leading-tight">
            <span className="text-white/80 text-xs">Remaining</span>
            <span className="text-white/80 text-xs">Budget</span>
          </div>
          <div className="relative">
            <span className="text-white text-4xl font-semibold tabular-nums">
              {formattedBudget}
            </span>
            <span className="absolute -top-2 -right-3 text-[#FFD700] text-sm">^</span>
          </div>
          <span className="text-white/40 text-sm pb-1">{budgetCurrency === "USD" ? "" : budgetCurrency}</span>
        </div>
      </div>
    </div>
  );
}
