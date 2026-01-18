import create from "zustand";
import type { StoredFeature } from "../types";

type FeaturesState = {
  features: StoredFeature[];
  addFeature: (f: StoredFeature) => void;
  updateFeature: (id: string, f: Partial<StoredFeature>) => void;
  removeFeature: (id: string) => void;
  clear: () => void;
};

export const useFeaturesStore = create<FeaturesState>((set) => ({
  features: [],
  addFeature: (f) => set((s) => ({ features: [...s.features, f] })),
  updateFeature: (id, f) =>
    set((s) => ({ features: s.features.map((x) => (x.id === id ? { ...x, ...f } : x)) })),
  removeFeature: (id) => set((s) => ({ features: s.features.filter((x) => x.id !== id) })),
  clear: () => set({ features: [] })
}));
