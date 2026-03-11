import Link from "next/link";

export function Nav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface/95 border-t border-white/10 py-2 px-4 flex justify-around text-sm z-50">
      <Link href="/" className="text-accent font-medium hover:opacity-90">
        Home
      </Link>
      <Link href="/missions" className="text-muted hover:text-white">
        Missions
      </Link>
      <Link href="/moves" className="text-muted hover:text-white">
        Moves
      </Link>
      <Link href="/profile" className="text-muted hover:text-white">
        Profile
      </Link>
      <Link href="/wishlist" className="text-muted hover:text-white">
        Wishlist
      </Link>
      <Link href="/dot" className="text-muted hover:text-white">
        DOT
      </Link>
    </nav>
  );
}
