export interface TunnelSegment {
  id: number;
  segment_code: string;
  length_m: string;
  chamber_type: string;
  elevation: string;
  risk_level: string;
  connected_segment_ids: number[];
}
