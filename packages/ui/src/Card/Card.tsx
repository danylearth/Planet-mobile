import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-[16px] bg-[#141414] border border-white/[0.08] overflow-hidden ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
