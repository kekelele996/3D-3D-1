import type { TunnelSegment } from "../types/TunnelSegment";

export const createDefaultTunnelSegment = (overrides: Partial<TunnelSegment> = {}): TunnelSegment => ({
  id: 1 as never,
  segment_code: "segment code 1" as never,
  length_m: "length m 1" as never,
  chamber_type: "ELECTRIC" as never,
  elevation: "elevation 1" as never,
  risk_level: "LOW" as never,
  connected_segment_ids: [1,2] as number[],
  ...overrides
});

export const createTunnelSegmentForm = createDefaultTunnelSegment;
export const createTunnelSegmentResponse = createDefaultTunnelSegment;
