/**
 * DOT chat endpoint — SSE streaming + conversation persistence.
 *
 * POST /api/chat — runs query() from the Claude Agent SDK and streams
 * the agent loop back as Server-Sent Events. Persists conversations
 * to ~/.planet/conversations/ for resume and brain save.
 *
 * GET    /api/chat/sessions          — list all conversations
 * GET    /api/chat/sessions/:id      — get a single conversation
 * DELETE /api/chat/sessions/:id      — delete a conversation
 * POST   /api/chat/sessions/:id/save — summarize + capture to Nexus brain
 */
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { streamSSE } from "hono/streaming";
import { runAgentQuery, type AgentQueryOptions } from "../lib/agent.ts";
import {
  listConversations,
  getConversation,
  deleteConversation,
  getOrCreateConversation,
  appendMessages,
  summarizeForBrain,
} from "../lib/conversations.ts";
import { getNexusClient } from "../lib/config.ts";

function isJsonObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const chat = new Hono();

// ── Session CRUD routes ──────────────────────────────────────────

chat.get("/sessions", (c) => {
  const sessions = listConversations();
  return c.json(sessions);
});

chat.get("/sessions/:id", (c) => {
  const conv = getConversation(c.req.param("id"));
  if (!conv) throw new HTTPException(404, { message: "Conversation not found" });
  return c.json(conv);
});

chat.delete("/sessions/:id", (c) => {
  const deleted = deleteConversation(c.req.param("id"));
  if (!deleted) throw new HTTPException(404, { message: "Conversation not found" });
  return c.json({ ok: true });
});

chat.post("/sessions/:id/save", async (c) => {
  const conv = getConversation(c.req.param("id"));
  if (!conv) throw new HTTPException(404, { message: "Conversation not found" });
  if (conv.messages.length === 0) {
    throw new HTTPException(400, { message: "Cannot save empty conversation" });
  }

  const summary = summarizeForBrain(conv);
  const nexus = getNexusClient();
  const result = await nexus.captureThought(summary, "private");
  return c.json({ ok: true, result });
});

// ── Main chat endpoint ───────────────────────────────────────────

chat.post("/", async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  if (!isJsonObject(body)) {
    throw new HTTPException(400, { message: "Invalid JSON body" });
  }

  const prompt = body["prompt"];
  if (typeof prompt !== "string" || prompt.length === 0) {
    throw new HTTPException(400, {
      message: "prompt must be a non-empty string",
    });
  }

  // Conversation persistence: client sends conversationId to resume
  const conversationId =
    typeof body["conversationId"] === "string"
      ? body["conversationId"]
      : undefined;

  const conv = getOrCreateConversation(conversationId, prompt);

  const options: AgentQueryOptions = {};
  if (typeof body["model"] === "string") options.model = body["model"];
  if (typeof body["maxTurns"] === "number") options.maxTurns = body["maxTurns"];
  // If resuming an existing conversation, use the stored sessionId
  if (typeof body["resume"] === "string") {
    options.resume = body["resume"];
  } else if (conv.sessionId) {
    options.resume = conv.sessionId;
  }
  if (typeof body["systemPrompt"] === "string") options.systemPrompt = body["systemPrompt"];
  if (body["mode"] === "brainstorm" || body["mode"] === "create") {
    options.mode = body["mode"];
  }

  const abortController = new AbortController();

  return streamSSE(c, async (stream) => {
    stream.onAbort(() => {
      abortController.abort();
    });

    let id = 0;
    const send = (event: string, data: unknown): Promise<void> =>
      stream.writeSSE({
        event,
        id: String(id++),
        data: JSON.stringify({ type: event, ...(data as Record<string, unknown>) }),
      });

    // Accumulate assistant response for persistence
    let assistantText = "";
    const toolsUsed: string[] = [];
    let capturedSessionId: string | undefined;

    try {
      for await (const message of runAgentQuery({
        prompt,
        options,
        abortController,
      })) {
        if (abortController.signal.aborted) break;

        if (message.type === "system" && message.subtype === "init") {
          capturedSessionId = message.session_id;
          await send("init", {
            session_id: message.session_id,
            model: message.model,
            conversationId: conv.id,
          });
          continue;
        }

        if (message.type === "assistant") {
          for (const block of message.message.content) {
            if (block.type === "text") {
              assistantText += block.text;
              await send("text", {
                session_id: message.session_id,
                text: block.text,
              });
            } else if (block.type === "tool_use") {
              toolsUsed.push(block.name);
              await send("tool_use", {
                session_id: message.session_id,
                id: block.id,
                name: block.name,
                input: block.input,
              });
            }
          }
          if (message.error !== undefined) {
            await send("error", {
              session_id: message.session_id,
              error: message.error,
            });
          }
          continue;
        }

        if (message.type === "result") {
          // Persist conversation on completion
          if (assistantText || toolsUsed.length > 0) {
            try {
              appendMessages(
                conv,
                prompt,
                assistantText,
                toolsUsed,
                capturedSessionId,
              );
            } catch (err) {
              console.error("Failed to persist conversation:", err);
            }
          }

          if (message.subtype === "success") {
            await send("result", {
              session_id: message.session_id,
              conversationId: conv.id,
              subtype: "success",
              result: message.result,
              num_turns: message.num_turns,
              duration_ms: message.duration_ms,
            });
          } else {
            await send("result", {
              session_id: message.session_id,
              conversationId: conv.id,
              subtype: message.subtype,
              errors: message.errors,
              num_turns: message.num_turns,
              duration_ms: message.duration_ms,
            });
          }
          continue;
        }
      }
    } catch (err) {
      // Still persist on error so the user doesn't lose context
      if (assistantText || toolsUsed.length > 0) {
        try {
          appendMessages(
            conv,
            prompt,
            assistantText || "[Error during response]",
            toolsUsed,
            capturedSessionId,
          );
        } catch (persistErr) {
          console.error("Failed to persist conversation on error:", persistErr);
        }
      }
      const errorText = err instanceof Error ? err.message : String(err);
      await send("error", { error: errorText });
    }
  });
});

export { chat };
