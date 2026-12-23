# API Documentation

Base URL (local development): `http://localhost:5000/api`

## Implemented Endpoints (Phase 1)

### Health Check
- **GET** `/api/health`
- **Auth:** None
- **Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "taskflow-ai-api",
  "environment": "development",
  "timestamp": "2026-12-23T06:13:16.000Z",
  "uptimeSeconds": 12
}
```

## Error Response Format

All error responses use a consistent JSON shape. Stack traces are omitted when `NODE_ENV=production`.

```json
{
  "status": "error",
  "message": "Route not found: GET /api/unknown"
}
```

## Planned Endpoint Groups (Upcoming Phases)

- `/api/auth` — Register, login, refresh token, logout (HTTP-only cookies)
- `/api/users` — Current user profile
- `/api/tasks` — Task CRUD, filtering, pagination
- `/api/categories` — Category CRUD
- `/api/analytics` — Productivity summaries and trends
- `/api/ai` — AI-assisted task prioritization and suggestions
