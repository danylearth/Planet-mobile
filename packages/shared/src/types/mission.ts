export type MissionPhase = 1 | 2 | 3 | 4;

export interface Mission {
  id: string;
  title: string;
  description: string;
  deadline: string;
  countdownEndsAt: string;
  dollarTarget: number;
  phase: MissionPhase;
  isActive: boolean;
  location?: string;
  dateContext?: string;
  imageUrl?: string;
  relatedMoveIds: string[];
}

export interface MissionStep {
  id: string;
  missionId: string;
  order: number;
  title: string;
  completed: boolean;
  subTasks: MissionSubTask[];
  meetingContext?: {
    avatarUrl: string;
    time: string;
    costUsd: number;
  };
}

export interface MissionSubTask {
  id: string;
  title: string;
  completed: boolean;
  productThumbnailUrl?: string;
}

export type CanvasNodeKind =
  | "widget"
  | "map"
  | "prompt"
  | "artifact"
  | "sticky"
  | "text"
  | "media"
  | "folder";

export interface CanvasNode {
  id: string;
  kind: CanvasNodeKind;
  title: string;
  prefix?: string;
  badgeCount?: number;
  href?: string;
  position: { x: number; y: number };
  mapImage?: string;
  /** Chat-specific fields */
  content?: string;
  status?: "idle" | "streaming" | "complete" | "error";
  toolsUsed?: string[];
  parentPromptId?: string;
  model?: string;
  /** Editable body content (sticky/text nodes) */
  body?: string;
  /** Media node URL */
  mediaUrl?: string;
  /** Folder → sub-canvas */
  childCanvasId?: string;
  /** Team member assignment */
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  agent?: NodeAgent;
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  style?: "solid" | "dashed";
}

/* ── Agent per node ───────────────────────────────────────────── */

export type AgentStatus = "idle" | "running" | "complete" | "error";

export interface AgentResult {
  id: string;
  /** What kind of result: person, location, content, media, reference, generic */
  kind: "person" | "location" | "content" | "media" | "reference" | "generic";
  title: string;
  subtitle?: string;
  /** Short description or summary */
  body: string;
  /** URL to image/media preview */
  imageUrl?: string;
  /** Structured metadata — schema varies by kind */
  meta?: Record<string, unknown>;
  /** User decision: null = unseen, true = approved, false = rejected */
  decision: boolean | null;
  /** ISO timestamp when this result was delivered */
  createdAt: string;
}

export interface NodeAgent {
  /** System prompt for this agent — combined with mission context at call time */
  systemPrompt: string;
  /** Claude model to use */
  model: string;
  /** Reference to the skill template that generated this node */
  skillTemplateId: string | null;
  /** Execution status */
  status: AgentStatus;
  /** Server-side conversation ID for resume */
  conversationId?: string;
  /** Session ID for Claude Agent SDK resume */
  sessionId?: string;
  /** Results delivered by this agent */
  results: AgentResult[];
  /** Number of unseen results */
  unseenCount: number;
}

export interface Canvas {
  id: string;
  missionId: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  deadlineAt: string;
  budgetRemaining: number;
  budgetCurrency: string;
  /** The high-level goal/objective for this mission canvas */
  objective?: string;
}

export interface ChatCanvas {
  id: string;
  conversationId?: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export interface TeamMember {
  id: string;
  displayName: string;
  avatarUrl: string;
  role: "owner" | "collaborator" | "viewer";
  isOnline: boolean;
}
