import type { Pipeline } from "../types/Pipeline";

export const createDefaultPipeline = (overrides: Partial<Pipeline> = {}): Pipeline => ({
  id: 1 as never,
  segment_id: 1 as never,
  pipeline_type: "ELECTRIC" as never,
  diameter: "diameter 1" as never,
  color_code: "color code 1" as never,
  pressure_value: "pressure value 1" as never,
  running_status: "OFFLINE" as never,
  ...overrides
});

export const createPipelineForm = createDefaultPipeline;
export const createPipelineResponse = createDefaultPipeline;
