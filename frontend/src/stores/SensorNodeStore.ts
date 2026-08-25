import { create } from "zustand";
import { listSensorNode } from "../api/SensorNode";
import type { SensorNode } from "../types/SensorNode";

type State = { rows: SensorNode[]; loading: boolean; load: () => Promise<void> };

export const useSensorNodeStore = create<State>((set) => ({
  rows: [],
  loading: false,
  async load() {
    set({ loading: true });
    set({ rows: await listSensorNode(), loading: false });
  }
}));
