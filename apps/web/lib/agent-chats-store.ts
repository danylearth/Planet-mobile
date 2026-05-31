"use client";

import { create } from "zustand";

/**
 * Per-node agent chats.
 *
 * Each canvas node can have an agent attached. When the user opens an
 * agent chat, it surfaces here as a floating window. Multiple agents
 * can be open at once. Minimised agents collapse to chat heads.
 *
 * This is in-memory state for the mock. When agents become real,
 * `messages` and `agentName` will be backed by the mission MD context
 * + a server-side conversation thread.
 */

export interface AgentMessage {
  id: string;
  role: "user" | "agent";
  text: string;
}

export interface AgentChat {
  nodeId: string;
  agentName: string;
  /** Short tag describing what kind of work this agent does — drives mock replies */
  agentRole?: string;
  messages: AgentMessage[];
  minimized: boolean;
  /** Order in which the chat was opened — used for stacking */
  opened: number;
}

interface AgentChatsState {
  chats: AgentChat[];
  /** Open or restore a chat. If already open, brings it forward (un-minimised). */
  openChat: (input: { nodeId: string; agentName: string; agentRole?: string; opener?: string }) => void;
  minimizeChat: (nodeId: string) => void;
  restoreChat: (nodeId: string) => void;
  closeChat: (nodeId: string) => void;
  sendMessage: (nodeId: string, text: string) => void;
}

export const useAgentChatsStore = create<AgentChatsState>((set, get) => ({
  chats: [],

  openChat: ({ nodeId, agentName, agentRole, opener }) => {
    const existing = get().chats.find((c) => c.nodeId === nodeId);
    if (existing) {
      // Un-minimise & push to front
      set((s) => ({
        chats: s.chats.map((c) =>
          c.nodeId === nodeId ? { ...c, minimized: false, opened: Date.now() } : c,
        ),
      }));
      return;
    }
    set((s) => ({
      chats: [
        ...s.chats,
        {
          nodeId,
          agentName,
          agentRole,
          minimized: false,
          opened: Date.now(),
          messages: opener
            ? [{ id: `agent-init-${nodeId}`, role: "agent", text: opener }]
            : [],
        },
      ],
    }));
  },

  minimizeChat: (nodeId) =>
    set((s) => ({
      chats: s.chats.map((c) =>
        c.nodeId === nodeId ? { ...c, minimized: true } : c,
      ),
    })),

  restoreChat: (nodeId) =>
    set((s) => ({
      chats: s.chats.map((c) =>
        c.nodeId === nodeId ? { ...c, minimized: false, opened: Date.now() } : c,
      ),
    })),

  closeChat: (nodeId) =>
    set((s) => ({
      chats: s.chats.filter((c) => c.nodeId !== nodeId),
    })),

  sendMessage: (nodeId, text) => {
    set((s) => ({
      chats: s.chats.map((c) => {
        if (c.nodeId !== nodeId) return c;
        const userMsg: AgentMessage = { id: `u-${Date.now()}`, role: "user", text };
        const reply: AgentMessage = {
          id: `a-${Date.now() + 1}`,
          role: "agent",
          text: mockReply(c.agentRole ?? c.agentName, text),
        };
        return { ...c, messages: [...c.messages, userMsg, reply] };
      }),
    }));
  },
}));

function mockReply(role: string, _userText: string): string {
  // Tiny stub bank — vary per role so the mock feels alive.
  const banks: Record<string, string[]> = {
    director: [
      "On it. Pulling 6 directors who match. I'll surface 3 by EOD with reels.",
      "Got it. Filtering by your stylistic notes — should I include music-video-only directors?",
    ],
    "camera operator": [
      "Noted. Format check: 35mm + Alexa Mini, or open to digital-only?",
      "Roger. I'll prioritise ops with motorsport experience first.",
    ],
    location: [
      "Scouting. Want me to bias toward permittable sites only?",
      "Adding 4 candidates. Sending photos + access notes shortly.",
    ],
    equipment: [
      "Adding to the list. Rental house preference?",
      "On it. I'll cross-check budget impact before confirming.",
    ],
    default: [
      "Got it — working on that now.",
      "Noted. I'll report back when I have something concrete.",
    ],
  };
  const key = role.toLowerCase();
  for (const [k, opts] of Object.entries(banks)) {
    if (key.includes(k)) return opts[Math.floor(Math.random() * opts.length)];
  }
  return banks.default[Math.floor(Math.random() * banks.default.length)];
}

/** Pick the agent's opening message based on the node title */
export function openerForNode(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("direct")) return "Hey — I'll find directors that match your aesthetic. What references should I anchor on?";
  if (t.includes("camera")) return "Camera ops on it. Any format constraints — film, digital, or both?";
  if (t.includes("location") || t.includes("map")) return "Scouting locations. Any geo, vibe, or permitting constraints?";
  if (t.includes("equip")) return "Equipment list incoming. What's the budget ceiling?";
  if (t.includes("research")) return "Researching. What angle should I prioritise first?";
  if (t.includes("person") || t.includes("people")) return "On it — what role or skill am I sourcing for?";
  return `Hi! I'm the ${title} agent. What would you like me to work on first?`;
}
