import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { BrainProvider } from "@/lib/brain-context";

export const metadata: Metadata = {
  title: "planet.earth",
  description: "Your brain, your AI, your OS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0a] antialiased">
        <Providers>
          <BrainProvider>
            {children}
          </BrainProvider>
        </Providers>
      </body>
    </html>
  );
}
