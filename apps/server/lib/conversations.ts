/**
 * Filesystem-based conversation persistence for DOT.
 *
 * Stores conversations as JSON files at ~/.planet/conversations/.
 * Each conversation tracks messages, session ID (for Claude SDK resume),
 * and metadata for listing/browsing.
 */
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  unlinkSync,
  existsSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";

const CONVERSATIONS_DIR = join(homedir(), ".planet", "conversations");

export interface ConversationMessage {
  role: "user" | "assistant";
  text: string;
  tools?: string[];
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  sessionId?: string; // Claude SDK session ID for resume
  createdAt: number;
  updatedAt: number;
  messages: ConversationMessage[];
}

export interface ConversationMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  preview: string; // First ~80 chars of last message
}

// ── Helpers ──────────────────────────────────────────────────────

function ensureDir(): void {
  if (!existsSync(CONVERSATIONS_DIR)) {
    mkdirSync(CONVERSATIONS_DIR, { recursive: true });
  }
}

function filePath(id: string): string {
  return join(CONVERSATIONS_DIR, `${id}.json`);
}

export function generateTitle(firstMessage: string): string {
  // Trim to ~50 chars at a word boundary
  const clean = firstMessage.replace(/\n/g, " ").trim();
  if (clean.length <= 50) return clean;
  const cut = clean.slice(0, 50);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut) + "...";
}

export function createConversationId(): string {
  return randomUUID();
}

// ── CRUD ─────────────────────────────────────────────────────────

export function listConversations(): ConversationMeta[] {
  ensureDir();
  const files = readdirSync(CONVERSATIONS_DIR).filter((f) =>
    f.endsWith(".json"),
  );

  const metas: ConversationMeta[] = [];
  for (const file of files) {
    try {
      const raw = readFileSync(join(CONVERSATIONS_DIR, file), "utf-8");
      const conv = JSON.parse(raw) as Conversation;
      const lastMsg = conv.messages[conv.messages.length - 1];
      metas.push({
        id: conv.id,
        title: conv.title,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        messageCount: conv.messages.length,
        preview: lastMsg
          ? lastMsg.text.slice(0, 80) + (lastMsg.text.length > 80 ? "..." : "")
          : "",
      });
    } catch {
      // Skip corrupted files
    }
  }

  // Most recent first
  return metas.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getConversation(id: string): Conversation | null {
  const path = filePath(id);
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw) as Conversation;
  } catch {
    return null;
  }
}

export function saveConversation(conv: Conversation): void {
  ensureDir();
  const path = filePath(conv.id);
  const tmpPath = path + ".tmp";
  // Atomic write: write to tmp, then rename
  writeFileSync(tmpPath, JSON.stringify(conv, null, 2), "utf-8");
  renameSync(tmpPath, path);
}

export function deleteConversation(id: string): boolean {
  const path = filePath(id);
  if (!existsSync(path)) return false;
  unlinkSync(path);
  return true;
}

/**
 * Create a new conversation or load an existing one.
 * If conversationId is provided and exists, returns it.
 * Otherwise creates a new conversation.
 */
export function getOrCreateConversation(
  conversationId?: string,
  firstMessage?: string,
): Conversation {
  if (conversationId) {
    const existing = getConversation(conversationId);
    if (existing) return existing;
  }

  const now = Date.now();
  return {
    id: conversationId ?? createConversationId(),
    title: firstMessage ? generateTitle(firstMessage) : "New conversation",
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

/**
 * Append a user message and an assistant response to a conversation,
 * then persist to disk.
 */
export function appendMessages(
  conv: Conversation,
  userText: string,
  assistantText: string,
  tools?: string[],
  sessionId?: string,
): void {
  const now = Date.now();

  conv.messages.push({
    role: "user",
    text: userText,
    timestamp: now,
  });

  conv.messages.push({
    role: "assistant",
    text: assistantText,
    tools: tools?.length ? tools : undefined,
    timestamp: now,
  });

  if (sessionId) {
    conv.sessionId = sessionId;
  }

  conv.updatedAt = now;

  // Update title from first user message if it's still the default
  if (conv.title === "New conversation" && userText) {
    conv.title = generateTitle(userText);
  }

  saveConversation(conv);
}

/**
 * Generate a summary of a conversation suitable for saving as a Nexus thought.
 */
export function summarizeForBrain(conv: Conversation): string {
  const userMessages = conv.messages.filter((m) => m.role === "user");
  const assistantMessages = conv.messages.filter((m) => m.role === "assistant");

  const topics = userMessages.map((m) => m.text.slice(0, 100)).join("; ");
  const toolsUsed = [
    ...new Set(
      assistantMessages.flatMap((m) => m.tools ?? []).map((t) =>
        t.replace(/mcp__nexus(__|-write__)/, ""),
      ),
    ),
  ];

  let summary = `DOT conversation: "${conv.title}"`;
  summary += `\n\nUser topics: ${topics}`;
  if (toolsUsed.length > 0) {
    summary += `\nTools used: ${toolsUsed.join(", ")}`;
  }
  summary += `\n${conv.messages.length} messages over ${Math.round((conv.updatedAt - conv.createdAt) / 60000)} minutes.`;

  // Include the last assistant message as the key takeaway
  const lastAssistant = assistantMessages[assistantMessages.length - 1];
  if (lastAssistant) {
    const excerpt =
      lastAssistant.text.length > 500
        ? lastAssistant.text.slice(0, 500) + "..."
        : lastAssistant.text;
    summary += `\n\nFinal response excerpt:\n${excerpt}`;
  }

  return summary;
}
