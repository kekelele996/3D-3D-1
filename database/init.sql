CREATE TABLE IF NOT EXISTS tunnel_segment (
  id INTEGER PRIMARY KEY,
  segment_code TEXT,
  length_m TEXT,
  chamber_type TEXT,
  elevation TEXT,
  risk_level TEXT,
  connected_segment_ids TEXT
);

CREATE TABLE IF NOT EXISTS pipeline (
  id INTEGER PRIMARY KEY,
  segment_id TEXT,
  pipeline_type TEXT,
  diameter TEXT,
  color_code TEXT,
  pressure_value TEXT,
  running_status TEXT
);

CREATE TABLE IF NOT EXISTS sensor_node (
  id INTEGER PRIMARY KEY,
  segment_id TEXT,
  sensor_type TEXT,
  position_xyz TEXT,
  reading_value TEXT,
  threshold TEXT,
  sensor_status TEXT
);

CREATE TABLE IF NOT EXISTS inspection_route (
  id INTEGER PRIMARY KEY,
  name TEXT,
  segment_ids TEXT,
  robot_speed TEXT,
  route_status TEXT,
  last_run_at TEXT
);

CREATE TABLE IF NOT EXISTS alarm_event (
  id INTEGER PRIMARY KEY,
  sensor_id TEXT,
  alarm_type TEXT,
  level TEXT,
  occurred_at TEXT,
  handled_status TEXT,
  note TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY,
  actor TEXT,
  action TEXT,
  target_type TEXT,
  target_id TEXT,
  created_at TEXT
);
