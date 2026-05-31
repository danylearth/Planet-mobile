"use client";

import { useMemo } from "react";
import type { TimelineEvent, TimelinePayload } from "@planet-earth/shared";
import { ActivityLine } from "./ActivityLine";
import { ActionMarker, EventMarker } from "./EventMarker";
import { MissionBracket } from "./MissionBracket";
import { NowCursor } from "./NowCursor";

interface Props {
  payload: TimelinePayload;
  nowMinute: number | null;
}

const Y_TICKS = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
const X_HOUR_LABELS = Array.from({ length: 25 }, (_, i) => i);

function startOfLocalDay(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

function minutesFromIso(iso: string, dayStart: number): number {
  return (new Date(iso).getTime() - dayStart) / 60_000;
}

export function TimelineCanvas({ payload, nowMinute }: Props) {
  const dayStart = useMemo(() => startOfLocalDay(payload.date).getTime(), [payload.date]);

  const focusedEvent: TimelineEvent | undefined = useMemo(() => {
    return (
      payload.events.find(
        (e) => e.missionId === payload.focusedMissionId && e.kind === "scheduled-event",
      ) ?? payload.events.find((e) => e.kind === "scheduled-event")
    );
  }, [payload]);

  return (
    <div
      className="absolute inset-0"
      style={{
        // Padding for axes — must match the SVG viewBox margins
        paddingLeft: "60px",
        paddingRight: "32px",
        paddingTop: "180px",
        paddingBottom: "100px",
      }}
    >
      <div className="relative w-full h-full">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-0 -translate-x-full pr-3 flex flex-col justify-between text-[11px] text-white/30 tabular-nums">
          {[...Y_TICKS].reverse().map((v) => (
            <span key={v}>{v === 1000 ? "1.00" : v}</span>
          ))}
        </div>

        {/* Y-axis dotted vertical guide on the right edge */}
        <div className="absolute top-0 bottom-0 w-px pointer-events-none" style={{ left: "56%" }}>
          <div className="w-full h-full border-l border-dotted border-white/10" />
        </div>

        {/* The chart itself */}
        <div className="absolute inset-0">
          {/* Activity line */}
          <ActivityLine
            metric={payload.metric}
            date={payload.date}
            glowMinute={nowMinute ?? undefined}
          />

          {/* Mission bracket (focused mission as right-rail card) */}
          {focusedEvent && (() => {
            const startMin = minutesFromIso(focusedEvent.startAt, dayStart);
            const endMin = minutesFromIso(focusedEvent.endAt, dayStart);
            const leftPct = (startMin / 1440) * 100;
            const widthPct = ((endMin - startMin) / 1440) * 100;
            return (
              <MissionBracket
                event={focusedEvent}
                leftPercent={leftPct}
                widthPercent={Math.max(widthPct, 4)}
              />
            );
          })()}

          {/* Event markers (other events along bottom) */}
          {payload.events
            .filter((e) => e.id !== focusedEvent?.id)
            .map((e) => {
              const startMin = minutesFromIso(e.startAt, dayStart);
              const endMin = minutesFromIso(e.endAt, dayStart);
              const leftPct = (startMin / 1440) * 100;
              const widthPct = Math.max(((endMin - startMin) / 1440) * 100, 0.6);
              return (
                <EventMarker
                  key={e.id}
                  event={e}
                  leftPercent={leftPct}
                  widthPercent={widthPct}
                />
              );
            })}

          {/* Action markers — humans and agents who completed actions */}
          {payload.actions.map((a) => {
            const minute = minutesFromIso(a.completedAt, dayStart);
            const leftPct = (minute / 1440) * 100;
            // Pin actions across two horizontal lanes so they're readable
            const lane = a.actor === "human" ? 28 : 18;
            return (
              <ActionMarker
                key={a.id}
                action={a}
                leftPercent={leftPct}
                topPercent={lane}
              />
            );
          })}

          {/* Now cursor */}
          <NowCursor minute={nowMinute ?? 0} visible={nowMinute !== null} />
        </div>

        {/* X-axis labels */}
        <div className="absolute left-0 right-0 -bottom-7 flex justify-between text-[11px] text-white/30 tabular-nums pointer-events-none">
          {X_HOUR_LABELS.map((h) => (
            <span key={h} style={{ transform: "translateX(-50%)" }}>
              {String(h).padStart(2, "0")}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
