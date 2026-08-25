import { mockData } from "../mocks/seedData";
import type { TunnelSegment } from "../types/TunnelSegment";

const endpoint = "/api/tunnel-segment";

export async function listTunnelSegment(): Promise<TunnelSegment[]> {
  if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) return await res.json();
    } catch {
      // Local mock fallback keeps the UI available during offline review.
    }
  }
  return [...(mockData.tunnelSegment as unknown as TunnelSegment[])];
}

export async function saveTunnelSegment(payload: TunnelSegment) {
  console.info("save TunnelSegment", payload);
  return payload;
}
