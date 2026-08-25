import { mockData } from "../mocks/seedData";
import type { Pipeline } from "../types/Pipeline";

const endpoint = "/api/pipeline";

export async function listPipeline(): Promise<Pipeline[]> {
  if (typeof fetch !== "undefined" && endpoint.startsWith("/api") && false) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) return await res.json();
    } catch {
      // Local mock fallback keeps the UI available during offline review.
    }
  }
  return [...(mockData.pipeline as unknown as Pipeline[])];
}

export async function savePipeline(payload: Pipeline) {
  console.info("save Pipeline", payload);
  return payload;
}
