import type {
  TimelineAction,
  TimelineAgentPresence,
  TimelineEvent,
  TimelineMetricPoint,
  TimelinePayload,
} from "../types";

function dateKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfLocalDay(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

function atMinute(date: string, minute: number): string {
  const start = startOfLocalDay(date);
  const t = new Date(start.getTime() + minute * 60_000);
  return t.toISOString();
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function seedFromDate(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
}

const AGENTS: TimelineAgentPresence[] = [
  { id: "a-dot", displayName: "DOT" },
  { id: "a-curator", displayName: "Curator" },
];

const EVENT_BLUEPRINTS: Array<Omit<TimelineEvent, "id" | "startAt" | "endAt"> & { startMin: number; endMin: number }> = [
  { kind: "scheduled-call", missionId: "m1", title: "Pit-crew briefing", startMin: 9 * 60 + 30, endMin: 10 * 60 },
  { kind: "scheduled-task", missionId: "m1", title: "Confirm garage pass", startMin: 10 * 60 + 15, endMin: 10 * 60 + 45 },
  { kind: "scheduled-event", missionId: "m1", title: "Planet build phase", startMin: 13 * 60 + 20, endMin: 14 * 60 + 20, location: "Monza paddock", distanceKm: 6.8 },
  { kind: "scheduled-task", missionId: "m3", title: "Tailor fitting", startMin: 15 * 60, endMin: 15 * 60 + 45 },
  { kind: "scheduled-call", missionId: "m3", title: "Stylist sync", startMin: 17 * 60 + 30, endMin: 18 * 60 },
  { kind: "scheduled-event", missionId: "m1", title: "Track-day debrief dinner", startMin: 20 * 60, endMin: 22 * 60 },
];

const ACTION_BLUEPRINTS: Array<{ missionId: string; actor: "human" | "agent"; agentName?: string; title: string; minute: number }> = [
  { missionId: "m1", actor: "human", title: "Booked pit lane access", minute: 7 * 60 + 45 },
  { missionId: "m1", actor: "agent", agentName: "DOT", title: "Drafted travel checklist", minute: 8 * 60 + 12 },
  { missionId: "m1", actor: "agent", agentName: "Curator", title: "Surfaced 4 driving gloves", minute: 8 * 60 + 40 },
  { missionId: "m3", actor: "human", title: "Approved capsule shortlist", minute: 9 * 60 + 5 },
  { missionId: "m1", actor: "human", title: "Confirmed transfer to Monza", minute: 11 * 60 + 10 },
  { missionId: "m3", actor: "agent", agentName: "Curator", title: "Reordered watch options", minute: 11 * 60 + 38 },
  { missionId: "m1", actor: "agent", agentName: "DOT", title: "Compiled paddock map", minute: 12 * 60 + 25 },
  { missionId: "m1", actor: "human", title: "Lunch at trattoria", minute: 13 * 60 + 5 },
  { missionId: "m3", actor: "human", title: "Picked summer scent", minute: 14 * 60 + 50 },
  { missionId: "m1", actor: "agent", agentName: "DOT", title: "Synced calendar with team", minute: 15 * 60 + 22 },
  { missionId: "m1", actor: "human", title: "Returned tailor fitting", minute: 15 * 60 + 55 },
  { missionId: "m3", actor: "agent", agentName: "Curator", title: "Routed two bag swaps", minute: 16 * 60 + 30 },
  { missionId: "m1", actor: "human", title: "Voice memo: race plan", minute: 17 * 60 + 5 },
  { missionId: "m1", actor: "agent", agentName: "DOT", title: "Booked dinner reservation", minute: 18 * 60 + 18 },
  { missionId: "m3", actor: "human", title: "Confirmed stylist brief", minute: 18 * 60 + 40 },
  { missionId: "m1", actor: "agent", agentName: "Curator", title: "Pushed 2 loot picks", minute: 19 * 60 + 12 },
  { missionId: "m1", actor: "human", title: "Toasted with crew", minute: 20 * 60 + 30 },
  { missionId: "m1", actor: "agent", agentName: "DOT", title: "Captured debrief notes", minute: 21 * 60 + 50 },
];

function buildMetric(date: string, events: TimelineEvent[], actions: TimelineAction[]): TimelineMetricPoint[] {
  const rand = seededRand(seedFromDate(date));
  const points: TimelineMetricPoint[] = [];
  const baseline = 180 + rand() * 80;

  const eventCenters = events.map((e) => {
    const s = startOfLocalDay(date).getTime();
    const start = (new Date(e.startAt).getTime() - s) / 60_000;
    const end = (new Date(e.endAt).getTime() - s) / 60_000;
    return { center: (start + end) / 2, width: Math.max(20, end - start), peak: 600 + rand() * 350 };
  });

  const actionMinutes = actions.map((a) => {
    const s = startOfLocalDay(date).getTime();
    return (new Date(a.completedAt).getTime() - s) / 60_000;
  });

  for (let m = 0; m < 1440; m += 5) {
    let intensity = baseline + Math.sin(m / 90) * 60 + (rand() - 0.5) * 80;

    for (const ec of eventCenters) {
      const dist = Math.abs(m - ec.center);
      if (dist < ec.width * 1.2) {
        const falloff = Math.max(0, 1 - (dist / (ec.width * 1.2)) ** 2);
        intensity += ec.peak * falloff;
      }
    }

    for (const am of actionMinutes) {
      const dist = Math.abs(m - am);
      if (dist < 25) {
        intensity += 220 * Math.max(0, 1 - dist / 25);
      }
    }

    intensity = Math.max(60, Math.min(1000, intensity));
    points.push({ t: atMinute(date, m), intensity: Math.round(intensity) });
  }
  return points;
}

export function mockTimelineFor(date: string): TimelinePayload {
  const events: TimelineEvent[] = EVENT_BLUEPRINTS.map((b, i) => ({
    id: `e-${date}-${i}`,
    missionId: b.missionId,
    kind: b.kind,
    title: b.title,
    startAt: atMinute(date, b.startMin),
    endAt: atMinute(date, b.endMin),
    location: b.location,
    distanceKm: b.distanceKm,
  }));

  const actions: TimelineAction[] = ACTION_BLUEPRINTS.map((b, i) => ({
    id: `a-${date}-${i}`,
    missionId: b.missionId,
    actor: b.actor,
    agentName: b.agentName,
    title: b.title,
    completedAt: atMinute(date, b.minute),
  }));

  return {
    date,
    events,
    actions,
    metric: buildMetric(date, events, actions),
    activeAgents: AGENTS,
    focusedMissionId: "m1",
  };
}

export const timelineMockToday: TimelinePayload = mockTimelineFor(dateKey(new Date()));
