"use client";

import Link from "next/link";
import Image from "next/image";
import { usePlayer } from "@planet-earth/shared";
import { Button } from "@planet-earth/ui";

export default function ProfilePage() {
  const { player, isLoading } = usePlayer();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-4">
        <Link href="/" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
      </div>
      <div className="relative h-64">
        {player?.portraitUrl ? (
          <Image
            src={player.portraitUrl}
            alt=""
            fill
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-white/10" />
        )}
      </div>
      <div className="px-6 -mt-8">
        <h1 className="text-white text-4xl font-bold">
          {player?.displayName ?? "Player"}
        </h1>
        <p className="text-muted text-lg">{player?.handle ?? "@player"}</p>
        <p className="text-muted text-sm">{player?.role ?? "Player"}</p>
        <div className="flex flex-wrap gap-2 mt-4">
          {(player?.supporterBadges ?? []).map((b) => (
            <span
              key={b}
              className="bg-white/10 text-white text-sm px-3 py-1 rounded-full"
            >
              {b}
            </span>
          ))}
        </div>
        <p className="text-accent font-bold text-2xl mt-4">
          ${player?.supporterValueUsd?.toLocaleString() ?? "0"} supporters
        </p>
        <div className="flex gap-4 mt-6">
          <Button variant="accent" className="flex-1">
            Support
          </Button>
          <Link href="/dot" className="flex-1">
            <Button variant="secondary" className="w-full">
              Chat
            </Button>
          </Link>
        </div>
      </div>
      <div className="flex border-b border-white/10 mt-8 px-6 gap-6">
        <span className="pb-3 border-b-2 border-accent text-accent font-bold">
          Shopping bag
        </span>
        <span className="pb-3 text-muted font-bold">Content</span>
        <span className="pb-3 text-muted font-bold">Video</span>
      </div>
      <div className="p-6">
        <p className="text-muted text-sm">Content gallery</p>
        <div className="flex flex-wrap gap-2 mt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="w-[30%] aspect-square bg-white/10 rounded-lg"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
