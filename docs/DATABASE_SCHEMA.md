# Database Schema (Planned)

> **Status:** Planned for subsequent phases. No Mongoose models are implemented in Phase 1.

TaskFlow AI uses **MongoDB** with **Mongoose**.

## Planned Collections

### `users`
- `_id`: ObjectId
- `name`: string (required)
- `email`: string (required, unique, indexed)
- `passwordHash`: string (required, bcrypt)
- `role`: `'user' | 'admin'` (default `'user'`)
- `createdAt`, `updatedAt`: Date

### `categories`
- `_id`: ObjectId
- `userId`: ObjectId (ref `User`, indexed)
- `name`: string (required)
- `color`: string (optional hex)
- `createdAt`, `updatedAt`: Date

### `tasks`
- `_id`: ObjectId
- `userId`: ObjectId (ref `User`, indexed)
- `categoryId`: ObjectId (ref `Category`, optional)
- `title`: string (required)
- `description`: string (optional)
- `status`: `'todo' | 'in_progress' | 'completed'` (default `'todo'`, indexed)
- `priority`: `'low' | 'medium' | 'high'` (default `'medium'`, indexed)
- `dueDate`: Date (optional, indexed)
- `completedAt`: Date (optional)
- `createdAt`, `updatedAt`: Date
