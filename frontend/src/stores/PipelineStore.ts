import { create } from "zustand";
import { listPipeline } from "../api/Pipeline";
import type { Pipeline } from "../types/Pipeline";

type State = { rows: Pipeline[]; loading: boolean; load: () => Promise<void> };

export const usePipelineStore = create<State>((set) => ({
  rows: [],
  loading: false,
  async load() {
    set({ loading: true });
    set({ rows: await listPipeline(), loading: false });
  }
}));
