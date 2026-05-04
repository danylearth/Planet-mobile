"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Brain" },
  { href: "/dot", label: "DOT" },
  { href: "/brain/search", label: "Search" },
  { href: "/brain/graph", label: "Graph" },
  { href: "/federation", label: "Peers" },
];

export function Nav() {
  const pathname = usePathname();

  // Home page has its own sidebar nav — hide the bottom bar
  if (pathname === "/") return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface/95 border-t border-white/10 py-2 px-4 flex justify-around text-sm z-50 backdrop-blur-sm">
      {links.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "text-accent font-medium"
                : "text-muted hover:text-white transition-colors"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
