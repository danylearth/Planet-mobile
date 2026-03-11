import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Planet.Earth",
  description: "Gamified OS — Mission Control",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-surface antialiased pb-16">
        <Providers>
          {children}
          <Nav />
        </Providers>
      </body>
    </html>
  );
}
