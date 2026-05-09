import { create } from "zustand";
import type { Node, Edge, NodeChange, EdgeChange } from "@xyflow/react";
import { applyNodeChanges, applyEdgeChanges } from "@xyflow/react";
import type {
  Canvas,
  CanvasNodeKind,
  TeamMember,
  AgentResult,
  NodeAgent,
  AgentStatus as SharedAgentStatus,
} from "@planet-earth/shared";

/* ── Types ─────────────────────────────────────────────────────── */

export type ToolId =
  | "select"
  | "pan"
  | "draw"
  | "sticky"
  | "media"
  | "text"
  | "arrow"
  | "react"
  | "comment";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "member";
  authorId?: string;
  authorName?: string;
  authorAvatarUrl?: string;
  text: string;
  /** Numbered steps the AI suggested — each can be added to canvas */
  steps?: { index: number; text: string; addedToCanvas: boolean }[];
}

export type AgentStatus = "running" | "complete" | "error";

export interface SpawnedAgent {
  id: string;
  task: string;
  parentNodeId?: string;
  status: AgentStatus;
  conversationId?: string;
  sessionId?: string;
  messages: ChatMessage[];
  minimized: boolean;
}

export interface CanvasStackFrame {
  canvasId: string;
  title: string;
  nodes: Node[];
  edges: Edge[];
}

/* ── Store interface ───────────────────────────────────────────── */

export interface MissionCanvasState {
  /* Canvas */
  nodes: Node[];
  edges: Edge[];
  activeTool: ToolId | null;
  selectedNodeIds: string[];

  /* Folder navigation */
  canvasStack: CanvasStackFrame[];
  currentCanvasId: string;
  childCanvases: Record<string, { nodes: Node[]; edges: Edge[] }>;

  /* AI chat */
  aiMessages: ChatMessage[];
  aiStreaming: boolean;
  aiConversationId: string | undefined;
  aiSessionId: string | undefined;

  /* Spawned agents */
  spawnedAgents: SpawnedAgent[];

  /* Team chat */
  teamMessages: ChatMessage[];
  teamMembers: TeamMember[];

  /* Mission objective */
  missionObjective: string;

  /* Context menu */
  contextMenu: { nodeId: string; x: number; y: number } | null;

  /* ── Actions — canvas ── */
  addNode: (
    kind: CanvasNodeKind,
    position: { x: number; y: number },
    data?: Record<string, unknown>,
  ) => string;
  removeNode: (id: string) => void;
  updateNodeData: (id: string, data: Record<string, unknown>) => void;
  /** Initialize agent on a node */
  initNodeAgent: (nodeId: string, agent: NodeAgent) => void;
  /** Update agent status on a node */
  setNodeAgentStatus: (nodeId: string, status: SharedAgentStatus) => void;
  /** Store conversation IDs on a node's agent */
  setNodeAgentConversation: (nodeId: string, convId: string, sessId: string) => void;
  /** Append results to a node's agent */
  addNodeAgentResults: (nodeId: string, results: AgentResult[]) => void;
  /** Set decision on a single result */
  setResultDecision: (nodeId: string, resultId: string, decision: boolean) => void;
  /** Get all results across all nodes (for the global selector view) */
  getAllResults: () => { nodeId: string; nodeTitle: string; result: AgentResult }[];
  setSelectedNodeIds: (ids: string[]) => void;
  setActiveTool: (tool: ToolId | null) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  initFromCanvas: (canvas: Canvas) => void;

  /* ── Actions — mission ── */
  setMissionObjective: (objective: string) => void;

  /* ── Actions — folders ── */
  pushCanvas: (childCanvasId: string, title: string) => void;
  popCanvas: () => void;

  /* ── Actions — AI chat ── */
  addAiMessage: (msg: ChatMessage) => void;
  setAiMessages: (msgs: ChatMessage[]) => void;
  setAiStreaming: (v: boolean) => void;
  setAiConversation: (convId: string, sessId: string) => void;
  appendToLastAiMessage: (text: string) => void;

  /* ── Actions — agents ── */
  spawnAgent: (task: string, parentNodeId?: string) => string;
  updateAgentStatus: (agentId: string, status: AgentStatus) => void;
  appendAgentMessage: (agentId: string, msg: ChatMessage) => void;
  toggleAgentMinimized: (agentId: string) => void;

  /* ── Actions — team ── */
  addTeamMessage: (msg: ChatMessage) => void;
  setTeamMembers: (members: TeamMember[]) => void;

  /* ── Actions — context menu ── */
  openContextMenu: (nodeId: string, x: number, y: number) => void;
  closeContextMenu: () => void;
}

/* ── Default edge style ────────────────────────────────────────── */

const EDGE_STYLE = {
  stroke: "rgba(255,255,255,0.35)",
  strokeWidth: 1,
  strokeDasharray: "2 6",
};

/* ── Helper: canvas node → React Flow node ─────────────────────── */

function canvasNodeToRF(n: Canvas["nodes"][number]): Node {
  return {
    id: n.id,
    type: n.kind,
    position: n.position,
    data: {
      prefix: n.prefix,
      title: n.title,
      badgeCount: n.badgeCount,
      href: n.href,
      mapImage: n.mapImage,
      body: n.body,
      mediaUrl: n.mediaUrl,
      childCanvasId: n.childCanvasId,
      assigneeId: n.assigneeId,
      assigneeName: n.assigneeName,
      assigneeAvatarUrl: n.assigneeAvatarUrl,
      agent: n.agent,
    },
    draggable: true,
    selectable: true,
  };
}

function canvasEdgeToRF(e: Canvas["edges"][number]): Edge {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    type: "default",
    animated: false,
    style: {
      ...EDGE_STYLE,
      strokeDasharray: e.style === "dashed" ? "2 6" : undefined,
    },
  };
}

/* ── Store ─────────────────────────────────────────────────────── */

let nodeCounter = 0;

export const useMissionCanvasStore = create<MissionCanvasState>((set, get) => ({
  /* ── Initial state ── */
  nodes: [],
  edges: [],
  activeTool: "select",
  selectedNodeIds: [],

  canvasStack: [],
  currentCanvasId: "root",
  childCanvases: {},

  aiMessages: [],
  aiStreaming: false,
  aiConversationId: undefined,
  aiSessionId: undefined,

  spawnedAgents: [],

  teamMessages: [],
  teamMembers: [],

  missionObjective: "",

  contextMenu: null,

  /* ── Canvas actions ── */

  addNode: (kind, position, data = {}) => {
    nodeCounter += 1;
    const id = `${kind}-${Date.now()}-${nodeCounter}`;
    const node: Node = {
      id,
      type: kind,
      position,
      data: {
        title: (data.title as string) ?? "Untitled",
        ...data,
      },
      draggable: true,
      selectable: true,
    };
    set((s) => ({ nodes: [...s.nodes, node] }));
    return id;
  },

  removeNode: (id) => {
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeIds: s.selectedNodeIds.filter((sid) => sid !== id),
      contextMenu: s.contextMenu?.nodeId === id ? null : s.contextMenu,
    }));
  },

  updateNodeData: (id, data) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...data } } : n,
      ),
    }));
  },

  initNodeAgent: (nodeId, agent) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, agent } } : n,
      ),
    }));
  },

  setNodeAgentStatus: (nodeId, status) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        return {
          ...n,
          data: {
            ...n.data,
            agent: { ...n.data.agent, status },
          },
        };
      }),
    }));
  },

  setNodeAgentConversation: (nodeId, convId, sessId) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        return {
          ...n,
          data: {
            ...n.data,
            agent: { ...n.data.agent, conversationId: convId, sessionId: sessId },
          },
        };
      }),
    }));
  },

  addNodeAgentResults: (nodeId, results) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        const existing = (n.data.agent as NodeAgent).results ?? [];
        return {
          ...n,
          data: {
            ...n.data,
            agent: {
              ...n.data.agent,
              results: [...existing, ...results],
              unseenCount: ((n.data.agent as NodeAgent).unseenCount ?? 0) + results.length,
            },
          },
        };
      }),
    }));
  },

  setResultDecision: (nodeId, resultId, decision) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.agent) return n;
        const agent = n.data.agent as NodeAgent;
        return {
          ...n,
          data: {
            ...n.data,
            agent: {
              ...agent,
              results: agent.results.map((r) =>
                r.id === resultId ? { ...r, decision } : r,
              ),
              unseenCount: Math.max(0, agent.unseenCount - 1),
            },
          },
        };
      }),
    }));
  },

  getAllResults: () => {
    const { nodes } = get();
    const all: { nodeId: string; nodeTitle: string; result: AgentResult }[] = [];
    for (const node of nodes) {
      const agent = node.data.agent as NodeAgent | undefined;
      if (!agent?.results) continue;
      for (const result of agent.results) {
        all.push({
          nodeId: node.id,
          nodeTitle: (node.data.title as string) ?? "Untitled",
          result,
        });
      }
    }
    return all;
  },

  setSelectedNodeIds: (ids) => set({ selectedNodeIds: ids }),

  setActiveTool: (tool) => set({ activeTool: tool }),

  onNodesChange: (changes) => {
    set((s) => ({ nodes: applyNodeChanges(changes, s.nodes) }));
  },

  onEdgesChange: (changes) => {
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges) }));
  },

  initFromCanvas: (canvas) => {
    const state = get();
    // If the store already has nodes for this canvas ID, don't overwrite —
    // this prevents the kickoff overlay's nodes from being wiped when
    // CanvasView mounts and calls initFromCanvas with an empty canvas prop.
    if (state.currentCanvasId === canvas.id && state.nodes.length > 0) {
      return;
    }
    set({
      nodes: canvas.nodes.map(canvasNodeToRF),
      edges: canvas.edges.map(canvasEdgeToRF),
      currentCanvasId: canvas.id,
      missionObjective: canvas.objective ?? "",
      canvasStack: [],
      selectedNodeIds: [],
      contextMenu: null,
    });
  },

  /* ── Mission actions ── */

  setMissionObjective: (objective) => set({ missionObjective: objective }),

  /* ── Folder actions ── */

  pushCanvas: (childCanvasId, title) => {
    const state = get();
    const frame: CanvasStackFrame = {
      canvasId: state.currentCanvasId,
      title,
      nodes: state.nodes,
      edges: state.edges,
    };

    const child = state.childCanvases[childCanvasId];
    set({
      canvasStack: [...state.canvasStack, frame],
      currentCanvasId: childCanvasId,
      nodes: child?.nodes ?? [],
      edges: child?.edges ?? [],
      selectedNodeIds: [],
      contextMenu: null,
    });
  },

  popCanvas: () => {
    const state = get();
    if (state.canvasStack.length === 0) return;

    // Save current canvas before popping
    const currentId = state.currentCanvasId;
    const updatedChildCanvases = {
      ...state.childCanvases,
      [currentId]: { nodes: state.nodes, edges: state.edges },
    };

    const stack = [...state.canvasStack];
    const parent = stack.pop()!;

    set({
      canvasStack: stack,
      currentCanvasId: parent.canvasId,
      nodes: parent.nodes,
      edges: parent.edges,
      childCanvases: updatedChildCanvases,
      selectedNodeIds: [],
      contextMenu: null,
    });
  },

  /* ── AI chat actions ── */

  addAiMessage: (msg) => {
    set((s) => ({ aiMessages: [...s.aiMessages, msg] }));
  },

  setAiMessages: (msgs) => set({ aiMessages: msgs }),

  setAiStreaming: (v) => set({ aiStreaming: v }),

  setAiConversation: (convId, sessId) => {
    set({ aiConversationId: convId, aiSessionId: sessId });
  },

  appendToLastAiMessage: (text) => {
    set((s) => {
      const msgs = [...s.aiMessages];
      if (msgs.length === 0) return s;
      const last = msgs[msgs.length - 1];
      msgs[msgs.length - 1] = { ...last, text: last.text + text };
      return { aiMessages: msgs };
    });
  },

  /* ── Agent actions ── */

  spawnAgent: (task, parentNodeId) => {
    const id = `agent-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const agent: SpawnedAgent = {
      id,
      task,
      parentNodeId,
      status: "running",
      messages: [],
      minimized: false,
    };
    set((s) => ({ spawnedAgents: [...s.spawnedAgents, agent] }));
    return id;
  },

  updateAgentStatus: (agentId, status) => {
    set((s) => ({
      spawnedAgents: s.spawnedAgents.map((a) =>
        a.id === agentId ? { ...a, status } : a,
      ),
    }));
  },

  appendAgentMessage: (agentId, msg) => {
    set((s) => ({
      spawnedAgents: s.spawnedAgents.map((a) =>
        a.id === agentId ? { ...a, messages: [...a.messages, msg] } : a,
      ),
    }));
  },

  toggleAgentMinimized: (agentId) => {
    set((s) => ({
      spawnedAgents: s.spawnedAgents.map((a) =>
        a.id === agentId ? { ...a, minimized: !a.minimized } : a,
      ),
    }));
  },

  /* ── Team actions ── */

  addTeamMessage: (msg) => {
    set((s) => ({ teamMessages: [...s.teamMessages, msg] }));
  },

  setTeamMembers: (members) => set({ teamMembers: members }),

  /* ── Context menu actions ── */

  openContextMenu: (nodeId, x, y) => set({ contextMenu: { nodeId, x, y } }),
  closeContextMenu: () => set({ contextMenu: null }),
}));
