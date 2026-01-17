import { create } from "zustand";

export const useUIStore = create((set) => ({
  quickMenuOpen: false,
  setQuickMenuOpen: (v) => set({ quickMenuOpen: v }),
}));
