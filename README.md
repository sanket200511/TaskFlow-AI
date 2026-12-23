# TaskFlow AI

An AI-powered Task and Productivity Management System built as a Graduate Software Engineer Trainee practical assignment for SyncSaS Technologies.

> **Official Organization:** SyncSaS Technologies GitHub (`[PLACEHOLDER: Add official SyncSaS Technologies GitHub organization URL]`)

## Current Implementation Status

**Complete Full-Stack Application Implemented**

- **Authentication & Security:** JWT HTTP-only cookies (`HS256`), bcrypt password hashing, refresh token rotation with reuse detection, Origin CSRF defense, fail-closed Zod env validation, per-user ownership isolation on every endpoint, AI rate limiting.
- **Backend Modules:** `auth`, `users`, `categories`, `tasks` (search, filter, sort, pagination), `analytics` (MongoDB aggregation pipelines), `ai` (Google Gemini provider abstraction with clearly labeled deterministic fallback).
- **Frontend Pages:** Dashboard (Recharts analytics), My Tasks (full CRUD + filters + pagination), Kanban Board (drag-and-drop with optimistic updates), Calendar (monthly view), Categories (CRUD + colors), AI Assistant (breakdown, description generator, priority queue, productivity suggestions), Profile & Settings.
- **Automated Tests:** Vitest + Supertest + React Testing Library covering auth, security, CRUD, ownership isolation, and AI endpoints.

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

## Screenshots

| Login | Dashboard |
| --- | --- |
| ![Login](screenshots/01-login.png) | ![Dashboard](screenshots/02-dashboard.png) |

| My Tasks | Kanban Board |
| --- | --- |
| ![My Tasks](screenshots/03-task-management.png) | ![Kanban Board](screenshots/04-kanban.png) |

| Calendar | Categories |
| --- | --- |
| ![Calendar](screenshots/05-calendar.png) | ![Categories](screenshots/06-categories.png) |

| AI Assistant | Profile & Settings |
| --- | --- |
| ![AI Assistant](screenshots/07-ai-assistant.png) | ![Settings](screenshots/08-settings.png) |

| Mobile Dashboard |
| --- |
| ![Mobile Dashboard](screenshots/09-mobile-dashboard.png) |

## Demo Data Seeding

Populate a dedicated demo account (idempotent; only resets records owned by that demo user):

```bash
# Optionally set DEMO_USER_EMAIL, DEMO_USER_PASSWORD, DEMO_USER_NAME in your local .env
npm run seed:demo --workspace=server
```

## Testing Commands

```bash
# Unit & API tests (Vitest + Supertest + React Testing Library)
npm test

# End-to-end browser tests (Playwright Chromium)
npx playwright install chromium
npm run test:e2e
```

## AI Provider & Fallback

TaskFlow AI integrates with Google Gemini server-side using `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.5-flash-lite`, verified live with HTTP `200 OK` and Zod-validated JSON output). Requests enforce a 10-second timeout and strict Zod output validation. When `GEMINI_API_KEY` is unset or the provider is temporarily unavailable, the backend returns a clearly labeled deterministic fallback (`source: "fallback"`, `model: "deterministic-template"`).

## AI Usage Disclosure

AI-assisted tools, including ChatGPT and Antigravity, were used during the development of TaskFlow AI.

Their assistance included:
- Planning the application architecture and technical implementation.
- Generating and refining code for frontend and backend modules.
- Debugging, reviewing, and improving implementation.
- Preparing documentation and project setup instructions.
- Assisting with test development and browser acceptance verification.

I reviewed the generated implementation, performed application testing, and used the resulting feedback to refine the project. AI tools were used as development assistance rather than being represented as independent human contributors.

## Contribution Guidelines

- Follow conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- Keep frontend and backend concerns separated within their respective workspaces.
- Validate all external input with Zod and never expose secrets or internal stack traces in production.
- Ensure `typecheck`, `lint`, `build`, and `test` pass before pushing.
