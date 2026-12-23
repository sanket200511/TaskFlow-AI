# API Documentation

Base URL (local development): `http://localhost:5000/api`

All authenticated requests use **HTTP-only cookies** (`taskflow_access_token` and `taskflow_refresh_token`). Frontend requests must send `credentials: 'include'`. State-changing endpoints enforce **Origin/Referer CSRF validation**.

## Health

### `GET /api/health`
Returns service status metadata (`200 OK`).

## Authentication

### `POST /api/auth/register`
Creates a user account, hashes the password with bcrypt, sets HTTP-only auth cookies, and returns `{ user }` (`201 Created`).
- Body: `{ name, email, password }`
- Errors: `400` validation error, `403` untrusted origin, `409` duplicate email

### `POST /api/auth/login`
Verifies credentials and sets HTTP-only auth cookies. Returns `{ user }` (`200 OK`).
- Body: `{ email, password }`
- Errors: `400` validation error, `401` invalid email or password, `403` untrusted origin

### `GET /api/auth/me`
Requires valid `taskflow_access_token` cookie. Returns `{ user }` (`200 OK`) or `401`.

### `POST /api/auth/refresh`
Rotates the refresh session cookie. If a revoked refresh token is reused, **all active sessions for that user are revoked** and cookies are cleared (`401`).

### `POST /api/auth/logout`
Revokes the active refresh session (if present), clears auth cookies, and returns `{ message: "Logged out successfully" }` (`200 OK`).

## Users

### `GET /api/users/me`
Requires valid access token cookie. Returns `{ user }` (`200 OK`).

### `PATCH /api/users/me`
Updates allowed profile fields (`name` only). Enforces CSRF validation and prevents mass assignment.

## Error Response Format

```json
{
  "status": "error",
  "message": "Invalid email or password"
}
```
Stack traces are omitted when `NODE_ENV=production`.
