"use client";

import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { brainCapture } from "@/lib/brain-context";

interface AppShellProps {
  children: React.ReactNode;
  /** Show the capture (+) button in sidebar. Default: true */
  showCapture?: boolean;
  /** Show the left sidebar. Default: true */
  showSidebar?: boolean;
  /** Custom background. Default: dark gradient */
  bg?: string;
}

export function AppShell({ children, showCapture = true, showSidebar = true, bg }: AppShellProps) {
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureText, setCaptureText] = useState("");
  const [capturing, setCapturing] = useState(false);

  const handleCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captureText.trim()) return;
    setCapturing(true);
    try {
      await brainCapture(captureText.trim());
      setCaptureText("");
      setCaptureOpen(false);
    } catch (err) {
      console.error("Capture failed:", err);
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden relative"
      style={{
        background: bg ?? "linear-gradient(135deg, #0a0a0a 0%, #0f0f1a 50%, #0a0a0a 100%)",
      }}
    >
      {showSidebar && <Sidebar />}

      {/* Main content area — full bleed, cards go behind floating sidebar */}
      <div className="absolute inset-0 overflow-auto">
        {children}
      </div>

      {/* Capture button — fixed bottom center */}
      {showCapture && (
        <button
          onClick={() => setCaptureOpen(true)}
          className="fixed bottom-6 left-6 z-[80] w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl shadow-black/40 hover:scale-105 active:scale-95 transition-transform"
          title="Capture thought"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}

      {/* Capture modal */}
      {captureOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setCaptureOpen(false); }}
        >
          <form
            onSubmit={handleCapture}
            className="bg-[#141420]/95 backdrop-blur-2xl rounded-2xl p-6 w-[500px] max-w-[90vw] shadow-2xl border border-white/[0.06]"
          >
            <h2 className="text-white text-lg font-semibold mb-4">Capture a thought</h2>
            <textarea
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full bg-white/[0.04] rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-white/20 resize-none h-32 border border-white/[0.06]"
              autoFocus
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setCaptureOpen(false)}
                className="px-4 py-2 text-white/40 text-sm hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={capturing || !captureText.trim()}
                className="px-5 py-2 bg-white text-black font-medium rounded-full text-sm disabled:opacity-50 hover:bg-white/90 transition-colors"
              >
                {capturing ? "Saving..." : "Capture"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
