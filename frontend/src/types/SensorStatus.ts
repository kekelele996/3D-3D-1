export const SensorStatus = ["NORMAL","OFFLINE","WARNING","ALARM"] as const;
export type SensorStatus = (typeof SensorStatus)[number];
export const SensorStatusText: Record<SensorStatus, string> = Object.fromEntries(SensorStatus.map((value) => [value, value.replace(/_/g, " ")])) as Record<SensorStatus, string>;
