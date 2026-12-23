# Database Schema

TaskFlow AI uses **MongoDB** with **Mongoose**.

## Implemented Collections (Phase 2)

### `users`
- `_id`: `ObjectId`
- `name`: `string` (required, trimmed, 2–100 chars)
- `email`: `string` (required, lowercase, trimmed, unique index)
- `passwordHash`: `string` (required, bcrypt 12 rounds, `select: false`)
- `createdAt`, `updatedAt`: `Date`

### `refreshsessions`
- `_id`: `ObjectId`
- `userId`: `ObjectId` (ref `User`, required, indexed)
- `tokenHash`: `string` (required, unique index, SHA-256 hash of refresh JWT)
- `expiresAt`: `Date` (required, TTL index `expireAfterSeconds: 0`)
- `revokedAt`: `Date | null` (default `null`)
- `replacedBySessionId`: `ObjectId | null` (ref `RefreshSession`, default `null`)
- `createdAt`: `Date`

Compound index: `{ userId: 1, revokedAt: 1 }`.

## Planned Collections (Upcoming Phases)

### `categories`
- `_id`, `userId`, `name`, `color`, `createdAt`, `updatedAt`

### `tasks`
- `_id`, `userId`, `categoryId`, `title`, `description`, `status`, `priority`, `dueDate`, `completedAt`, `createdAt`, `updatedAt`
