"use client";

import Link from "next/link";
import Image from "next/image";
import { useWishlist } from "@planet-earth/shared";

export default function WishlistPage() {
  const { wishlist, isLoading } = useWishlist();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading wishlist...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-6">
        <Link href="/" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        <div className="flex items-center justify-between mt-4">
          <h1 className="text-white text-3xl font-bold">Year Wishlist</h1>
          {wishlist.length > 0 && (
            <span className="bg-accent text-black text-sm font-bold px-2 py-1 rounded-full">
              {wishlist.length}
            </span>
          )}
        </div>
      </div>
      <div className="px-6 pb-24 grid grid-cols-2 gap-4">
        {wishlist.map((item) => (
          <Link key={item.id} href={`/moves/${item.moveId}`}>
            <div className="rounded-xl overflow-hidden">
              <div className="relative aspect-square">
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
                {item.priority <= 2 && (
                  <span className="absolute top-2 right-2 bg-accent text-black text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.priority}
                  </span>
                )}
              </div>
              <div className="p-2 bg-surface-elevated">
                <p className="text-accent font-bold">
                  ${item.priceUsd.toLocaleString()}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
