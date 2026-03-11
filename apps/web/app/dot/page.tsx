"use client";

import Link from "next/link";
import Image from "next/image";
import { useDOT } from "@planet-earth/shared";
import { useRef, useState } from "react";

export default function DOTChatPage() {
  const { messages, sendMessage, isPending, lastSuggestedMoves } = useDOT();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  };

  const suggestedMoves = lastSuggestedMoves ?? [];

  return (
    <main className="min-h-screen bg-surface flex flex-col">
      <div className="pt-14 px-6 pb-4 flex items-center justify-between">
        <Link href="/" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        <h1 className="text-white text-xl font-bold">DOT</h1>
        <span className="w-12" />
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-6 pb-4 space-y-4"
      >
        {messages.length === 0 && (
          <div className="py-8 text-center text-muted">
            Ask DOT anything. Missions, loot, next move.
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={msg.role === "player" ? "flex justify-end" : "flex justify-start"}
          >
            {msg.role === "player" ? (
              <div className="bg-white/10 rounded-2xl rounded-tr-sm px-4 py-3 max-w-[85%]">
                <p className="text-white">{msg.content}</p>
              </div>
            ) : (
              <div className="max-w-[85%]">
                <div className="bg-white/5 rounded-2xl rounded-tl-sm px-4 py-3 border border-white/10">
                  <p className="text-white font-bold">{msg.content}</p>
                </div>
                {msg.id === messages[messages.length - 1]?.id &&
                  suggestedMoves.length > 0 && (
                    <div className="flex gap-3 mt-3 overflow-x-auto pb-2">
                      {suggestedMoves.map((m) => (
                        <Link
                          key={m.id}
                          href={`/moves/${m.id}`}
                          className="shrink-0 w-32 rounded-xl overflow-hidden border border-white/10 hover:border-accent/50"
                        >
                          <div className="relative h-32">
                            <Image
                              src={m.imageUrl}
                              alt={m.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="p-2 bg-surface-elevated">
                            <p className="text-white text-xs font-bold line-clamp-1">
                              {m.name}
                            </p>
                            <p className="text-accent text-xs font-bold">
                              ${m.priceUsd.toLocaleString()}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>
        ))}
        {isPending && (
          <div className="flex justify-start">
            <div className="bg-white/5 rounded-2xl rounded-tl-sm px-4 py-3">
              <p className="text-muted">DOT is thinking...</p>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="px-6 pb-8 pt-2 flex items-center gap-2 bg-surface border-t border-white/10"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add text..."
          className="flex-1 bg-white/10 rounded-full px-4 py-3 text-white text-base placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <button
          type="submit"
          className="w-12 h-12 rounded-full bg-accent text-black font-bold flex items-center justify-center shrink-0 hover:opacity-90"
        >
          🎤
        </button>
      </form>
    </main>
  );
}
