"use client";

import Link from "next/link";
import Image from "next/image";
import { usePlayer, useNotifications } from "@planet-earth/shared";
import { Avatar, GlassCard, Button } from "@planet-earth/ui";

function formatTime() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export default function MissionControlPage() {
  const { player } = usePlayer();
  const { notifications, unreadCount } = useNotifications();

  return (
    <main className="relative min-h-screen">
      <div className="absolute inset-0">
        <Image
          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800"
          alt=""
          fill
          className="object-cover"
          priority
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70" />

      <div className="relative pt-14 px-6 pb-8 flex flex-col min-h-screen">
        <header className="flex justify-between items-start">
          <div>
            <h1 className="text-white text-4xl font-bold">{formatTime()}</h1>
            <p className="text-muted text-sm mt-1">{formatDate()}</p>
          </div>
          <Link href="/profile">
            <Avatar
              src={player?.avatarUrl ?? null}
              alt={player?.displayName ?? "Player"}
              size="lg"
              className="border-2 border-white/30"
            />
          </Link>
        </header>

        <div className="mt-4 flex items-center gap-2">
          <span className="text-accent font-bold text-lg">Tasks · Mail</span>
          {unreadCount > 0 && (
            <span className="bg-accent text-black text-xs font-bold px-2 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-end">
          <GlassCard className="p-4 mb-6">
            <h2 className="text-white font-bold text-lg">
              {notifications[0]?.title ?? "Mission update"}
            </h2>
            <p className="text-muted text-sm mt-1 line-clamp-2">
              {notifications[0]?.body ?? "Race Weekend — 2 days left. You're on phase 2."}
            </p>
          </GlassCard>

          <div className="flex justify-center gap-8 mb-6">
            <Link href="/moves" className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-xl">
                🛒
              </div>
              <span className="text-muted text-xs mt-1">Shopping</span>
            </Link>
            <Link href="/missions" className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-xl">
                ✓
              </div>
              <span className="text-muted text-xs mt-1">Tasks</span>
            </Link>
            <Link href="/wishlist" className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-xl">
                ♥
              </div>
              <span className="text-muted text-xs mt-1">Wishlist</span>
            </Link>
          </div>

          <div className="flex flex-col items-center">
            <Link href="/dot">
              <Button variant="accent" size="lg" className="w-24 h-24 rounded-full">
                DOT
              </Button>
            </Link>
            <p className="text-muted text-sm mt-2">Tap to talk to DOT</p>
          </div>
        </div>
      </div>
    </main>
  );
}
