import type { AlarmEvent } from "../types/AlarmEvent";

export const createDefaultAlarmEvent = (overrides: Partial<AlarmEvent> = {}): AlarmEvent => ({
  id: 1 as never,
  sensor_id: 1 as never,
  alarm_type: "ELECTRIC" as never,
  level: "LOW" as never,
  occurred_at: "2026-06-11T09:00:00Z" as never,
  handled_status: "OFFLINE" as never,
  note: "note 1" as never,
  ...overrides
});

export const createAlarmEventForm = createDefaultAlarmEvent;
export const createAlarmEventResponse = createDefaultAlarmEvent;
