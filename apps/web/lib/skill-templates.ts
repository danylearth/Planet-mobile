import type { CanvasNodeKind } from "@planet-earth/shared";

/* ── Skill template data model ─────────────────────────────────── */

export interface SkillTemplate {
  id: string;
  label: string;
  description: string;
  category: "find" | "create" | "produce" | "organize";
  nodeKind: CanvasNodeKind;
  /** CSS background value for the card thumbnail */
  bg: string;
  emoji: string;
}

export const CATEGORIES: { id: SkillTemplate["category"]; label: string }[] = [
  { id: "find", label: "Find" },
  { id: "create", label: "Create" },
  { id: "produce", label: "Produce" },
  { id: "organize", label: "Organize" },
];

export const SKILL_TEMPLATES: SkillTemplate[] = [
  // Find
  {
    id: "research",
    label: "Research a Topic",
    description: "Deep-dive into any subject via your brain",
    category: "find",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(59,130,246,0.25), rgba(49,46,129,0.4))",
    emoji: "🔍",
  },
  {
    id: "find-person",
    label: "Find a Person",
    description: "Source someone for a role or skill",
    category: "find",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(6,182,212,0.25), rgba(30,58,138,0.4))",
    emoji: "👤",
  },
  {
    id: "find-location",
    label: "Find a Location",
    description: "Scout and evaluate locations",
    category: "find",
    nodeKind: "map",
    bg: "linear-gradient(135deg, rgba(20,184,166,0.25), rgba(6,78,59,0.4))",
    emoji: "📍",
  },
  {
    id: "find-inspiration",
    label: "Find Inspiration",
    description: "Curate references and mood boards",
    category: "find",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(56,189,248,0.25), rgba(30,64,175,0.4))",
    emoji: "✨",
  },

  // Create
  {
    id: "generate-content",
    label: "Generate Content",
    description: "Create images, video, or documents",
    category: "create",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(76,29,149,0.4))",
    emoji: "⚡",
  },
  {
    id: "make-thumbnail",
    label: "Make a Thumbnail",
    description: "Design eye-catching thumbnails",
    category: "create",
    nodeKind: "media",
    bg: "linear-gradient(135deg, rgba(236,72,153,0.25), rgba(136,19,55,0.4))",
    emoji: "🖼️",
  },
  {
    id: "design-poster",
    label: "Design a Poster",
    description: "Craft posters, flyers, and print assets",
    category: "create",
    nodeKind: "media",
    bg: "linear-gradient(135deg, rgba(217,70,239,0.25), rgba(76,29,149,0.4))",
    emoji: "🎨",
  },
  {
    id: "write-script",
    label: "Write a Script",
    description: "Draft scripts, copy, or narratives",
    category: "create",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(167,139,250,0.25), rgba(49,46,129,0.4))",
    emoji: "📜",
  },

  // Produce
  {
    id: "make-soundtrack",
    label: "Make a Soundtrack",
    description: "Compose or source music and sound",
    category: "produce",
    nodeKind: "media",
    bg: "linear-gradient(135deg, rgba(244,63,94,0.25), rgba(127,29,29,0.4))",
    emoji: "🎵",
  },
  {
    id: "plan-shoot",
    label: "Plan a Shoot",
    description: "Organise crew, gear, and schedule",
    category: "produce",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(245,158,11,0.25), rgba(154,52,18,0.4))",
    emoji: "🎬",
  },
  {
    id: "edit-video",
    label: "Edit a Video",
    description: "Cut, grade, and finish video content",
    category: "produce",
    nodeKind: "media",
    bg: "linear-gradient(135deg, rgba(249,115,22,0.25), rgba(120,53,15,0.4))",
    emoji: "✂️",
  },
  {
    id: "build-deck",
    label: "Build a Deck",
    description: "Create presentations and pitch decks",
    category: "produce",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(250,204,21,0.25), rgba(120,53,15,0.4))",
    emoji: "📊",
  },

  // Organize
  {
    id: "schedule-task",
    label: "Schedule a Task",
    description: "Plan and track a to-do or milestone",
    category: "organize",
    nodeKind: "widget",
    bg: "linear-gradient(135deg, rgba(132,204,22,0.25), rgba(22,101,52,0.4))",
    emoji: "📅",
  },
  {
    id: "add-folder",
    label: "Add a Folder",
    description: "Group items in a sub-canvas",
    category: "organize",
    nodeKind: "folder",
    bg: "linear-gradient(135deg, rgba(168,162,158,0.25), rgba(41,37,36,0.4))",
    emoji: "📁",
  },
  {
    id: "quick-note",
    label: "Quick Note",
    description: "Jot down a quick annotation",
    category: "organize",
    nodeKind: "sticky",
    bg: "linear-gradient(135deg, rgba(16,185,129,0.25), rgba(19,78,74,0.4))",
    emoji: "📝",
  },
];

/** Look up a skill template by ID */
export function getTemplateById(id: string): SkillTemplate | undefined {
  return SKILL_TEMPLATES.find((t) => t.id === id);
}

/** Fallback gradient for freeform nodes with no matching template */
export const FREEFORM_BG = "linear-gradient(135deg, rgba(120,120,130,0.25), rgba(40,40,50,0.4))";
