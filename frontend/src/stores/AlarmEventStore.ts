import { create } from "zustand";
import { listAlarmEvent } from "../api/AlarmEvent";
import type { AlarmEvent } from "../types/AlarmEvent";

type State = { rows: AlarmEvent[]; loading: boolean; load: () => Promise<void> };

export const useAlarmEventStore = create<State>((set) => ({
  rows: [],
  loading: false,
  async load() {
    set({ loading: true });
    set({ rows: await listAlarmEvent(), loading: false });
  }
}));
