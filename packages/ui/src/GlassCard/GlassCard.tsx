import type { HTMLAttributes } from "react";

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function GlassCard({ children, className = "", ...props }: GlassCardProps) {
  return (
    <div
      className={`rounded-[20px] bg-white/[0.08] backdrop-blur-[12px] border border-white/[0.12] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
