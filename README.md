# TaskFlow AI

An AI-powered Task and Productivity Management System built as a Graduate Software Engineer Trainee practical assignment for SyncSaS Technologies.

> **Official Organization:** SyncSaS Technologies GitHub (`[PLACEHOLDER: Add official SyncSaS Technologies GitHub organization URL]`)

## Current Implementation Status

**Phase 2 – Security Hardening, Authentication & Identity Management (Complete)**

- npm workspaces monorepo (`client` and `server`) with hardened Zod environment validation
- MongoDB + Mongoose `User` and `RefreshSession` models (bcrypt password hashing, SHA-256 refresh token hashes, TTL cleanup)
- Authentication APIs (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/refresh`, `/api/auth/logout`) and `/api/users/me`
- Secure HTTP-only cookie authentication (`HS256` explicit algorithm), refresh token rotation with reuse detection, and Origin-based CSRF protection
- Frontend authentication pages (`/login`, `/register`), protected routes, and session restoration with TanStack Query (no tokens in `localStorage`/`sessionStorage`)
- Automated tests across backend (Vitest + Supertest) and frontend (Vitest + React Testing Library)

Task CRUD, categories, analytics, and AI features are planned for upcoming phases.

## Planned Features (Upcoming Phases)

- User authentication (JWT access/refresh tokens via HTTP-only cookies, bcrypt password hashing)
- Task management (CRUD, priorities, due dates, statuses, search & filtering)
- Category management
- Productivity analytics dashboards (Recharts)
- AI-assisted task prioritization and productivity suggestions

## Technology Stack

### Frontend (`client/`)
- React 19, TypeScript, Vite 6
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7
- TanStack Query v5
- Recharts, Lucide React

### Backend (`server/`)
- Node.js (>=20), Express 4, TypeScript
- MongoDB & Mongoose 8
- Zod (environment & request validation)
- JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`
- Helmet, CORS, Morgan

### Testing & Tooling
- Vitest, Supertest, React Testing Library
- ESLint 9 (flat config), Prettier 3
- npm workspaces

## Architecture Overview

TaskFlow AI uses a **Modular Monolith** architecture with two separate workspace applications (`client/` and `server/`). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

## Local Installation

```bash
git clone https://github.com/sanket200511/TaskFlow-AI.git
cd TaskFlow-AI
npm install
```

## Environment Configuration

Copy `.env.example` to `.env` and fill in your local values:

```bash
cp .env.example .env
```

Never commit `.env` or real secrets to version control.

## Development Commands

```bash
# Run frontend and backend concurrently
npm run dev

# Run individually
npm run dev:client
npm run dev:server

# Typecheck & build all workspaces
npm run typecheck
npm run build

# Lint & format
npm run lint
npm run format:check

# Run tests
npm test
```

## Contribution Guidelines

- Follow conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- Keep frontend and backend concerns separated within their respective workspaces.
- Validate all external input with Zod and never expose secrets or internal stack traces in production.
- Ensure `typecheck`, `lint`, `build`, and `test` pass before pushing.
