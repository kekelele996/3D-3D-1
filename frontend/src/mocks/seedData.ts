export const mockData = {
  "tunnelSegment": [
    {
      "id": 1,
      "segment_code": "segment code 1",
      "length_m": "length m 1",
      "chamber_type": "ELECTRIC",
      "elevation": "elevation 1",
      "risk_level": "LOW",
      "connected_segment_ids": [
        1,
        2
      ]
    },
    {
      "id": 2,
      "segment_code": "segment code 2",
      "length_m": "length m 2",
      "chamber_type": "GAS",
      "elevation": "elevation 2",
      "risk_level": "MEDIUM",
      "connected_segment_ids": [
        1,
        2
      ]
    },
    {
      "id": 3,
      "segment_code": "segment code 3",
      "length_m": "length m 3",
      "chamber_type": "COMMUNICATION",
      "elevation": "elevation 3",
      "risk_level": "HIGH",
      "connected_segment_ids": [
        1,
        2
      ]
    }
  ],
  "pipeline": [
    {
      "id": 1,
      "segment_id": 1,
      "pipeline_type": "ELECTRIC",
      "diameter": "diameter 1",
      "color_code": "color code 1",
      "pressure_value": "pressure value 1",
      "running_status": "OFFLINE"
    },
    {
      "id": 2,
      "segment_id": 2,
      "pipeline_type": "GAS",
      "diameter": "diameter 2",
      "color_code": "color code 2",
      "pressure_value": "pressure value 2",
      "running_status": "WARNING"
    },
    {
      "id": 3,
      "segment_id": 3,
      "pipeline_type": "COMMUNICATION",
      "diameter": "diameter 3",
      "color_code": "color code 3",
      "pressure_value": "pressure value 3",
      "running_status": "NORMAL"
    }
  ],
  "sensorNode": [
    {
      "id": 1,
      "segment_id": 1,
      "sensor_type": "ELECTRIC",
      "position_xyz": "position xyz 1",
      "reading_value": "reading value 1",
      "threshold": "threshold 1",
      "sensor_status": "OFFLINE"
    },
    {
      "id": 2,
      "segment_id": 2,
      "sensor_type": "GAS",
      "position_xyz": "position xyz 2",
      "reading_value": "reading value 2",
      "threshold": "threshold 2",
      "sensor_status": "WARNING"
    },
    {
      "id": 3,
      "segment_id": 3,
      "sensor_type": "COMMUNICATION",
      "position_xyz": "position xyz 3",
      "reading_value": "reading value 3",
      "threshold": "threshold 3",
      "sensor_status": "NORMAL"
    }
  ],
  "inspectionRoute": [
    {
      "id": 1,
      "name": "name 1",
      "segment_ids": [
        1,
        2
      ],
      "robot_speed": "robot speed 1",
      "route_status": "OFFLINE",
      "last_run_at": "2026-06-11T09:00:00Z"
    },
    {
      "id": 2,
      "name": "name 2",
      "segment_ids": [
        1,
        2
      ],
      "robot_speed": "robot speed 2",
      "route_status": "WARNING",
      "last_run_at": "2026-06-12T09:00:00Z"
    },
    {
      "id": 3,
      "name": "name 3",
      "segment_ids": [
        1,
        2
      ],
      "robot_speed": "robot speed 3",
      "route_status": "NORMAL",
      "last_run_at": "2026-06-13T09:00:00Z"
    }
  ],
  "alarmEvent": [
    {
      "id": 1,
      "sensor_id": 1,
      "alarm_type": "ELECTRIC",
      "level": "LOW",
      "occurred_at": "2026-06-11T09:00:00Z",
      "handled_status": "OFFLINE",
      "note": "note 1"
    },
    {
      "id": 2,
      "sensor_id": 2,
      "alarm_type": "GAS",
      "level": "MEDIUM",
      "occurred_at": "2026-06-12T09:00:00Z",
      "handled_status": "WARNING",
      "note": "note 2"
    },
    {
      "id": 3,
      "sensor_id": 3,
      "alarm_type": "COMMUNICATION",
      "level": "HIGH",
      "occurred_at": "2026-06-13T09:00:00Z",
      "handled_status": "NORMAL",
      "note": "note 3"
    }
  ]
} as const;
