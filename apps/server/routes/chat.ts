/**
 * DOT chat endpoint — SSE streaming.
 *
 * POST /api/chat — runs query() from the Claude Agent SDK and streams
 * the agent loop back as Server-Sent Events.
 *
 * Adapted from Canvas's chat.ts. Simplified: no board_id / session
 * management for v1 (DOT doesn't need persistent sessions yet).
 */
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { streamSSE } from "hono/streaming";
import { runAgentQuery, type AgentQueryOptions } from "../lib/agent.ts";

function isJsonObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const chat = new Hono();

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

  const options: AgentQueryOptions = {};
  if (typeof body["model"] === "string") options.model = body["model"];
  if (typeof body["maxTurns"] === "number") options.maxTurns = body["maxTurns"];
  if (typeof body["resume"] === "string") options.resume = body["resume"];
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
        data: JSON.stringify(data),
      });

    try {
      for await (const message of runAgentQuery({
        prompt,
        options,
        abortController,
      })) {
        if (abortController.signal.aborted) break;

        if (message.type === "system" && message.subtype === "init") {
          await send("init", {
            session_id: message.session_id,
            model: message.model,
          });
          continue;
        }

        if (message.type === "assistant") {
          for (const block of message.message.content) {
            if (block.type === "text") {
              await send("text", {
                session_id: message.session_id,
                text: block.text,
              });
            } else if (block.type === "tool_use") {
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
          if (message.subtype === "success") {
            await send("result", {
              session_id: message.session_id,
              subtype: "success",
              result: message.result,
              num_turns: message.num_turns,
              duration_ms: message.duration_ms,
            });
          } else {
            await send("result", {
              session_id: message.session_id,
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
      const errorText = err instanceof Error ? err.message : String(err);
      await send("error", { error: errorText });
    }
  });
});

export { chat };
