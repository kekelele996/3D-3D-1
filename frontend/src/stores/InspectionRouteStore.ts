import { create } from "zustand";
import { listInspectionRoute } from "../api/InspectionRoute";
import type { InspectionRoute } from "../types/InspectionRoute";

type State = { rows: InspectionRoute[]; loading: boolean; load: () => Promise<void> };

export const useInspectionRouteStore = create<State>((set) => ({
  rows: [],
  loading: false,
  async load() {
    set({ loading: true });
    set({ rows: await listInspectionRoute(), loading: false });
  }
}));
