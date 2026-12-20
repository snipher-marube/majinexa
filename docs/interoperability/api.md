# Api

Public GET /api/v1/health/ checks process availability. GET /api/v1/ready/ checks PostGIS and returns 503 on database failure. Probes must omit exception details.
