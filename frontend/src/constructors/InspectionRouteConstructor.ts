import type { InspectionRoute } from "../types/InspectionRoute";

export const createDefaultInspectionRoute = (overrides: Partial<InspectionRoute> = {}): InspectionRoute => ({
  id: 1 as never,
  name: "name 1" as never,
  segment_ids: [1,2] as number[],
  robot_speed: "robot speed 1" as never,
  route_status: "OFFLINE" as never,
  last_run_at: "2026-06-11T09:00:00Z" as never,
  ...overrides
});

export const createInspectionRouteForm = createDefaultInspectionRoute;
export const createInspectionRouteResponse = createDefaultInspectionRoute;
