import { create } from "zustand";
import type { Node, Edge } from "@xyflow/react";

/* ── Types ─────────────────────────────────────────────────────── */

export interface PromptNodeData {
  content: string;
  model?: string;
  status: "submitted" | "complete";
  [key: string]: unknown;
}

export interface ArtifactNodeData {
  content: string;
  status: "streaming" | "complete" | "error";
  toolsUsed: string[];
  parentPromptId: string;
  [key: string]: unknown;
}

export interface SkillEntry {
  id: string;
  name: string;
  description: string;
  source: string;
}

export interface ConversationMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  preview: string;
}

interface PersistedMessage {
  role: "user" | "dot";
  text: string;
  tools?: string[];
}

/* ── Constants ─────────────────────────────────────────────────── */

const PROMPT_WIDTH = 300;
const ARTIFACT_OFFSET_X = 380;
const PAIR_SPACING_X = 550;

const DASHED_EDGE_STYLE = {
  stroke: "rgba(255,255,255,0.25)",
  strokeWidth: 1,
  strokeDasharray: "6 4",
};

/* ── Store ─────────────────────────────────────────────────────── */

export type CanvasDockView = "none" | "team" | "ai";

export interface CanvasChatState {
  /* Canvas */
  nodes: Node[];
  edges: Edge[];

  /* Chat session */
  conversationId: string | undefined;
  sessionId: string | undefined;
  streaming: boolean;
  activeArtifactId: string | undefined;

  /* Model & skills */
  selectedModel: { id: string; label: string };
  availableSkills: SkillEntry[];
  skillSystemPrompt: string | undefined;

  /* Conversations */
  conversations: ConversationMeta[];

  /* Canvas dock — only one of team / ai is open at a time */
  dockView: CanvasDockView;
  setDockView: (v: CanvasDockView) => void;

  /* Actions */
  addPromptNode: (text: string, position: { x: number; y: number }, model?: string) => string;
  addArtifactNode: (promptNodeId: string) => string;
  appendToArtifact: (nodeId: string, text: string) => void;
  setArtifactStatus: (nodeId: string, status: "streaming" | "complete" | "error") => void;
  addToolToArtifact: (nodeId: string, toolName: string) => void;
  updateNodePosition: (nodeId: string, position: { x: number; y: number }) => void;
  setConversation: (conversationId: string, sessionId: string) => void;
  setStreaming: (streaming: boolean) => void;
  setActiveArtifactId: (id: string | undefined) => void;
  setSelectedModel: (model: { id: string; label: string }) => void;
  setAvailableSkills: (skills: SkillEntry[]) => void;
  setSkillSystemPrompt: (prompt: string | undefined) => void;
  setConversations: (convs: ConversationMeta[]) => void;
  loadConversation: (messages: PersistedMessage[], conversationId: string, sessionId?: string) => void;
  clearCanvas: () => void;
  onNodesChange: (changes: import("@xyflow/react").NodeChange[]) => void;
}

export const MODELS = [
  { id: "claude-opus-4-5", label: "Opus 4" },
  { id: "claude-sonnet-4-5", label: "Sonnet 4" },
  { id: "claude-haiku-4-5", label: "Haiku 4" },
] as const;

export const useCanvasChatStore = create<CanvasChatState>((set, get) => ({
  /* ── Initial state ── */
  nodes: [],
  edges: [],
  conversationId: undefined,
  sessionId: undefined,
  streaming: false,
  activeArtifactId: undefined,
  selectedModel: { id: MODELS[0].id, label: MODELS[0].label },
  availableSkills: [],
  skillSystemPrompt: undefined,
  conversations: [],

  dockView: "none",
  setDockView: (v) => set({ dockView: v }),

  /* ── Node actions ── */

  addPromptNode: (text, position, model) => {
    const id = `prompt-${Date.now()}`;
    const node: Node = {
      id,
      type: "prompt",
      position,
      data: {
        content: text,
        model: model ?? get().selectedModel.label,
        status: "submitted",
      } satisfies PromptNodeData,
      draggable: true,
      selectable: true,
    };
    set((s) => ({ nodes: [...s.nodes, node] }));
    return id;
  },

  addArtifactNode: (promptNodeId) => {
    const id = `artifact-${Date.now()}`;
    const state = get();
    const promptNode = state.nodes.find((n) => n.id === promptNodeId);
    const pos = promptNode
      ? { x: promptNode.position.x + ARTIFACT_OFFSET_X, y: promptNode.position.y }
      : { x: ARTIFACT_OFFSET_X, y: 0 };

    const node: Node = {
      id,
      type: "artifact",
      position: pos,
      data: {
        content: "",
        status: "streaming",
        toolsUsed: [],
        parentPromptId: promptNodeId,
      } satisfies ArtifactNodeData,
      draggable: true,
      selectable: true,
    };

    const edge: Edge = {
      id: `e-${promptNodeId}-${id}`,
      source: promptNodeId,
      target: id,
      type: "default",
      style: DASHED_EDGE_STYLE,
    };

    set((s) => ({
      nodes: [...s.nodes, node],
      edges: [...s.edges, edge],
      activeArtifactId: id,
    }));
    return id;
  },

  appendToArtifact: (nodeId, text) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, content: (n.data.content as string) + text } }
          : n,
      ),
    }));
  },

  setArtifactStatus: (nodeId, status) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, status } } : n,
      ),
    }));
  },

  addToolToArtifact: (nodeId, toolName) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                toolsUsed: [...((n.data.toolsUsed as string[]) ?? []), toolName],
              },
            }
          : n,
      ),
    }));
  },

  updateNodePosition: (nodeId, position) => {
    set((s) => ({
      nodes: s.nodes.map((n) => (n.id === nodeId ? { ...n, position } : n)),
    }));
  },

  /* ── Session actions ── */

  setConversation: (conversationId, sessionId) => {
    set({ conversationId, sessionId });
  },

  setStreaming: (streaming) => set({ streaming }),
  setActiveArtifactId: (id) => set({ activeArtifactId: id }),
  setSelectedModel: (model) => set({ selectedModel: model }),
  setAvailableSkills: (skills) => set({ availableSkills: skills }),
  setSkillSystemPrompt: (prompt) => set({ skillSystemPrompt: prompt }),
  setConversations: (convs) => set({ conversations: convs }),

  /* ── Load conversation from persisted messages ── */

  loadConversation: (messages, conversationId, sessionId) => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    let pairIndex = 0;

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role !== "user") continue;

      const promptId = `prompt-loaded-${pairIndex}`;
      const artifactId = `artifact-loaded-${pairIndex}`;
      const x = pairIndex * PAIR_SPACING_X;

      nodes.push({
        id: promptId,
        type: "prompt",
        position: { x, y: 0 },
        data: {
          content: msg.text,
          status: "complete",
        } satisfies PromptNodeData,
        draggable: true,
        selectable: true,
      });

      // Find the next assistant message
      const assistantMsg = messages[i + 1]?.role === "dot" ? messages[i + 1] : null;
      if (assistantMsg) {
        nodes.push({
          id: artifactId,
          type: "artifact",
          position: { x: x + ARTIFACT_OFFSET_X, y: 0 },
          data: {
            content: assistantMsg.text,
            status: "complete",
            toolsUsed: assistantMsg.tools ?? [],
            parentPromptId: promptId,
          } satisfies ArtifactNodeData,
          draggable: true,
          selectable: true,
        });

        edges.push({
          id: `e-${promptId}-${artifactId}`,
          source: promptId,
          target: artifactId,
          type: "default",
          style: DASHED_EDGE_STYLE,
        });
      }

      pairIndex++;
    }

    set({
      nodes,
      edges,
      conversationId,
      sessionId,
      streaming: false,
      activeArtifactId: undefined,
    });
  },

  clearCanvas: () => {
    set({
      nodes: [],
      edges: [],
      conversationId: undefined,
      sessionId: undefined,
      streaming: false,
      activeArtifactId: undefined,
      skillSystemPrompt: undefined,
    });
  },

  /* ── React Flow node change handler ── */

  onNodesChange: (changes) => {
    // Apply position changes from drag
    set((s) => {
      const updated = [...s.nodes];
      for (const change of changes) {
        if (change.type === "position" && change.position) {
          const idx = updated.findIndex((n) => n.id === change.id);
          if (idx !== -1) {
            updated[idx] = { ...updated[idx], position: change.position };
          }
        }
      }
      return { nodes: updated };
    });
  },
}));
