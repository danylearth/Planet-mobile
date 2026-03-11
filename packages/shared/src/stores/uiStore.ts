import { create } from "zustand";

export type SheetId = "wishlist" | "mission-steps" | "dot-chat" | null;

interface UIState {
  theme: "dark" | "light";
  activeSheet: SheetId;
  setTheme: (theme: "dark" | "light") => void;
  openSheet: (id: SheetId) => void;
  closeSheet: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "dark",
  activeSheet: null,
  setTheme: (theme) => set({ theme }),
  openSheet: (id) => set({ activeSheet: id }),
  closeSheet: () => set({ activeSheet: null }),
}));
