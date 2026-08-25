import { mockData } from "../mocks/seedData";
import type { SensorNode } from "../types/SensorNode";

const endpoint = "/api/sensor-node";

export async function listSensorNode(): Promise<SensorNode[]> {
  if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) return await res.json();
    } catch {
      // Local mock fallback keeps the UI available during offline review.
    }
  }
  return [...(mockData.sensorNode as unknown as SensorNode[])];
}

export async function saveSensorNode(payload: SensorNode) {
  console.info("save SensorNode", payload);
  return payload;
}
