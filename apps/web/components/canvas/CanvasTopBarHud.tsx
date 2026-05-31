"use client";

import { useEffect, useState } from "react";

interface CanvasTopBarHudProps {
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

export function CanvasTopBarHud({ deadlineAt, budgetRemaining, budgetCurrency }: CanvasTopBarHudProps) {
  const [time, setTime] = useState(() => formatCountdown(deadlineAt));

  useEffect(() => {
    const id = setInterval(() => setTime(formatCountdown(deadlineAt)), 1000);
    return () => clearInterval(id);
  }, [deadlineAt]);

  const formattedBudget = budgetRemaining.toLocaleString("en-US");

  return (
    <div className="hidden md:flex items-center gap-5 px-5 py-2 rounded-2xl bg-black/40 border border-white/[0.06]">
      <div className="flex flex-col items-start leading-tight">
        <span className="text-[#FFD700] text-[10px] font-bold uppercase tracking-wider">Dedline</span>
        <span className="text-white font-mono text-xl font-bold tabular-nums tracking-tight">{time}</span>
      </div>
      <div className="w-px h-7 bg-white/10" />
      <div className="flex items-end gap-2 leading-tight">
        <div className="flex flex-col">
          <span className="text-white/60 text-[10px]">Remaining</span>
          <span className="text-white/60 text-[10px]">Budget</span>
        </div>
        <div className="relative flex items-end">
          <span className="text-white text-xl font-semibold tabular-nums">{formattedBudget}</span>
          <span className="absolute -top-1 -right-2.5 text-[#FFD700] text-xs">^</span>
        </div>
        {budgetCurrency !== "USD" && (
          <span className="text-white/40 text-xs pb-0.5">{budgetCurrency}</span>
        )}
      </div>
    </div>
  );
}
