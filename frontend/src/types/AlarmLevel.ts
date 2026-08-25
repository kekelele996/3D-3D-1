export const AlarmLevel = ["INFO","WARNING","MAJOR","CRITICAL"] as const;
export type AlarmLevel = (typeof AlarmLevel)[number];
export const AlarmLevelText: Record<AlarmLevel, string> = Object.fromEntries(AlarmLevel.map((value) => [value, value.replace(/_/g, " ")])) as Record<AlarmLevel, string>;
