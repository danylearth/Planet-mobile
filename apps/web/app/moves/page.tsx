"use client";

import Link from "next/link";
import Image from "next/image";
import { useMoves } from "@planet-earth/shared";
import { ProductCard } from "@planet-earth/ui";

export default function MovesPage() {
  const { moves, isLoading } = useMoves();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading moves...</p>
      </main>
    );
  }

  const featured = moves[0];
  const rest = moves.slice(1);

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-6">
        <Link href="/" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        <h1 className="text-white text-3xl font-bold mt-4">Moves</h1>
        <p className="text-muted text-sm">Loot that counts</p>
      </div>
      <div className="px-6 pb-24">
        {featured && (
          <Link href={`/moves/${featured.id}`} className="block mb-6">
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden">
              <Image
                src={featured.imageUrl}
                alt={featured.name}
                fill
                className="object-cover"
              />
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-black/60">
                <p className="text-muted text-xs">@{featured.brandHandle}</p>
                <h2 className="text-white text-2xl font-bold">{featured.name}</h2>
                <p
                  className="text-xl font-bold mt-1"
                  style={{ color: featured.accentColor ?? "#FFD700" }}
                >
                  ${featured.priceUsd.toLocaleString()}
                </p>
              </div>
            </div>
          </Link>
        )}
        <p className="text-muted text-sm mb-3">More</p>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {rest.map((m) => (
            <Link key={m.id} href={`/moves/${m.id}`} className="shrink-0 w-40">
              <ProductCard
                name={m.name}
                brandHandle={m.brandHandle}
                priceUsd={m.priceUsd}
                imageUrl={m.imageUrl}
                accentColor={m.accentColor}
              />
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
