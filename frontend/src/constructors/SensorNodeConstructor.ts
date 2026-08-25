import type { SensorNode } from "../types/SensorNode";

export const createDefaultSensorNode = (overrides: Partial<SensorNode> = {}): SensorNode => ({
  id: 1 as never,
  segment_id: 1 as never,
  sensor_type: "ELECTRIC" as never,
  position_xyz: "position xyz 1" as never,
  reading_value: "reading value 1" as never,
  threshold: "threshold 1" as never,
  sensor_status: "OFFLINE" as never,
  ...overrides
});

export const createSensorNodeForm = createDefaultSensorNode;
export const createSensorNodeResponse = createDefaultSensorNode;
