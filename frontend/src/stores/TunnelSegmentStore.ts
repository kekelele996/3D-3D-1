import { create } from "zustand";
import { listTunnelSegment } from "../api/TunnelSegment";
import type { TunnelSegment } from "../types/TunnelSegment";

type State = { rows: TunnelSegment[]; loading: boolean; load: () => Promise<void> };

export const useTunnelSegmentStore = create<State>((set) => ({
  rows: [],
  loading: false,
  async load() {
    set({ loading: true });
    set({ rows: await listTunnelSegment(), loading: false });
  }
}));
