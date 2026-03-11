import type { HTMLAttributes } from "react";

export interface CountdownTimerProps extends HTMLAttributes<HTMLDivElement> {
  /** Formatted countdown string e.g. "00:12:32:12" or "01:18:23 Left" */
  value: string;
  variant?: "default" | "urgent";
  className?: string;
}

export function CountdownTimer({
  value,
  variant = "default",
  className = "",
  ...props
}: CountdownTimerProps) {
  const colorClass = variant === "urgent" ? "text-[#DC2626]" : "text-[#FFD700]";
  return (
    <div
      className={`font-mono text-2xl md:text-3xl font-bold tabular-nums ${colorClass} ${className}`}
      {...props}
    >
      {value}
    </div>
  );
}
