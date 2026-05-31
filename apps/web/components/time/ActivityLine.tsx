"use client";

import { useMemo } from "react";
import type { TimelineMetricPoint } from "@planet-earth/shared";

interface Props {
  metric: TimelineMetricPoint[];
  date: string;
  /** Optional: highlight a vertical band around this minute (the "Now" glow). */
  glowMinute?: number;
}

const MAX_INTENSITY = 1000;

export function ActivityLine({ metric, date, glowMinute }: Props) {
  const path = useMemo(() => {
    if (metric.length === 0) return "";
    const start = startOfLocalDay(date).getTime();
    const pts = metric.map((p) => {
      const minute = (new Date(p.t).getTime() - start) / 60_000;
      const x = (minute / 1440) * 1440;
      const y = 600 - (Math.max(0, Math.min(MAX_INTENSITY, p.intensity)) / MAX_INTENSITY) * 540 - 30;
      return [x, y] as const;
    });
    const d = pts
      .map(([x, y], i) => {
        if (i === 0) return `M ${x.toFixed(2)} ${y.toFixed(2)}`;
        const [px, py] = pts[i - 1]!;
        const cx = (px + x) / 2;
        return `Q ${px.toFixed(2)} ${py.toFixed(2)} ${cx.toFixed(2)} ${((py + y) / 2).toFixed(2)}`;
      })
      .join(" ");
    return d;
  }, [metric, date]);

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 1440 600"
      preserveAspectRatio="none"
    >
      <defs>
        {glowMinute !== undefined && (
          <radialGradient id="now-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {glowMinute !== undefined && (
        <ellipse
          cx={glowMinute}
          cy={420}
          rx={180}
          ry={180}
          fill="url(#now-glow)"
        />
      )}

      <path
        d={path}
        stroke="rgba(255,255,255,0.42)"
        strokeWidth={1.2}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function startOfLocalDay(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}
