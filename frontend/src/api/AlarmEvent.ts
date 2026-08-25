import { mockData } from "../mocks/seedData";
import type { AlarmEvent } from "../types/AlarmEvent";

const endpoint = "/api/alarm-event";

export async function listAlarmEvent(): Promise<AlarmEvent[]> {
  if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) return await res.json();
    } catch {
      // Local mock fallback keeps the UI available during offline review.
    }
  }
  return [...(mockData.alarmEvent as unknown as AlarmEvent[])];
}

export async function saveAlarmEvent(payload: AlarmEvent) {
  console.info("save AlarmEvent", payload);
  return payload;
}
