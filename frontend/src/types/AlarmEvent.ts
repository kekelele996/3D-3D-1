export interface AlarmEvent {
  id: number;
  sensor_id: number;
  alarm_type: string;
  level: string;
  occurred_at: string;
  handled_status: string;
  note: string;
}
