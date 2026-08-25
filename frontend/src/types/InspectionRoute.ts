export interface InspectionRoute {
  id: number;
  name: string;
  segment_ids: number[];
  robot_speed: string;
  route_status: string;
  last_run_at: string;
}
