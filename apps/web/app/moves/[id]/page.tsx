"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useMove } from "@planet-earth/shared";

export default function MoveDetailPage() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const { move, isLoading } = useMove(id ?? null);

  if (!id || isLoading || !move) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <Link
        href="/moves"
        className="absolute top-14 left-6 z-10 text-accent text-lg hover:underline"
      >
        ← Back
      </Link>
      <div className="relative aspect-[4/5]">
        <Image
          src={move.imageUrl}
          alt={move.name}
          fill
          className="object-cover"
        />
      </div>
      <div className="p-6">
        <p className="text-muted text-sm">@{move.brandHandle}</p>
        <h1 className="text-white text-4xl font-bold mt-1">{move.name}</h1>
        <p
          className="text-3xl font-bold mt-2"
          style={{ color: move.accentColor ?? "#FFD700" }}
        >
          ${move.priceUsd.toLocaleString()}
        </p>
        {move.description && (
          <p className="text-muted text-sm mt-4">{move.description}</p>
        )}
      </div>
      <div className="h-12 mx-6 rounded-full bg-white/10 flex items-center justify-center mb-24">
        <span className="text-muted text-sm">Now — timeline scrubber</span>
      </div>
    </main>
  );
}
