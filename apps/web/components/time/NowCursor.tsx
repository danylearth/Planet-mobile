"use client";

import { motion } from "framer-motion";

interface Props {
  /** 0–1440 minutes-of-day. */
  minute: number;
  /** Total chart width in % of container. The cursor is positioned within axis area. */
  visible: boolean;
}

export function NowCursor({ minute, visible }: Props) {
  if (!visible) return null;
  const leftPercent = (minute / 1440) * 100;

  return (
    <>
      {/* Vertical line */}
      <motion.div
        className="absolute top-[12%] bottom-[80px] w-px bg-accent/30 pointer-events-none z-15"
        style={{ left: `${leftPercent}%` }}
        animate={{ left: `${leftPercent}%` }}
        transition={{ type: "tween", duration: 0.6, ease: "easeOut" }}
      />
      {/* Now pill on the X-axis */}
      <motion.div
        className="absolute -translate-x-1/2 z-30"
        style={{ left: `${leftPercent}%`, bottom: "30px" }}
        animate={{ left: `${leftPercent}%` }}
        transition={{ type: "tween", duration: 0.6, ease: "easeOut" }}
      >
        <div className="bg-black/60 backdrop-blur-xl border border-accent/60 rounded-full px-5 py-2 flex items-center gap-2">
          {/* dotted hash decoration like the mockup */}
          <div className="flex items-center gap-[2px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="w-px h-2 bg-accent/70" />
            ))}
          </div>
          <span className="text-accent text-xs font-medium tracking-wide">Now</span>
          <div className="flex items-center gap-[2px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="w-px h-2 bg-accent/70" />
            ))}
          </div>
        </div>
      </motion.div>
    </>
  );
}
