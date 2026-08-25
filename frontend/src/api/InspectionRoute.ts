import { mockData } from "../mocks/seedData";
import type { InspectionRoute } from "../types/InspectionRoute";

const endpoint = "/api/inspection-route";

export async function listInspectionRoute(): Promise<InspectionRoute[]> {
  if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) return await res.json();
    } catch {
      // Local mock fallback keeps the UI available during offline review.
    }
  }
  return [...(mockData.inspectionRoute as unknown as InspectionRoute[])];
}

export async function saveInspectionRoute(payload: InspectionRoute) {
  console.info("save InspectionRoute", payload);
  return payload;
}
