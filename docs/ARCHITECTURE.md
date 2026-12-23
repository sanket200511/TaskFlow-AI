# Architecture Overview

TaskFlow AI follows a **Modular Monolith** architecture managed with **npm workspaces**.

## Workspace Structure

```text
taskflow-ai/
├── client/                  # React + Vite + TypeScript frontend
│   └── src/
│       ├── app/             # Application root & providers
│       ├── components/      # Shared UI components
│       ├── features/        # Feature-based modules (e.g., status)
│       ├── hooks/           # Shared React hooks
│       ├── layouts/         # Page layouts
│       ├── lib/             # Library setup (QueryClient, etc.)
│       ├── routes/          # React Router configuration
│       ├── services/        # API client functions
│       ├── test/            # Test setup
│       ├── types/           # Shared frontend TypeScript types
│       └── utils/           # Pure utility helpers
├── server/                  # Express + TypeScript backend
│   ├── src/
│   │   ├── config/          # Env validation (Zod) & DB connection
│   │   ├── middleware/      # Error handler, 404 handler
│   │   ├── modules/         # Feature modules (auth, users, tasks, categories, analytics, ai)
│   │   ├── shared/          # Shared errors, helpers, types
│   │   ├── app.ts           # Express app factory (no DB/listen side effects)
│   │   └── server.ts        # Server bootstrap & graceful shutdown
│   └── tests/               # API integration tests (Supertest)
├── docs/                    # Architecture, schema, API docs
├── screenshots/             # Documentation screenshots
├── .env.example             # Environment variable template
├── .gitignore
├── eslint.config.js
├── package.json
└── README.md
```

## Key Decisions

1. **Modular Monolith over Microservices**: Keeps deployment and local development simple while enforcing clear module boundaries for `auth`, `users`, `tasks`, `categories`, `analytics`, and `ai`.
2. **Separated `app.ts` and `server.ts`**: `createApp()` builds the Express instance without starting a network listener or opening a database connection, making it directly testable with Supertest.
3. **Explicit CORS with Credentials**: Origins are read from `CORS_ORIGIN` and validated explicitly rather than using `*`, preparing for secure HTTP-only authentication cookies.
4. **Fail-Fast Environment Validation**: `server/src/config/env.ts` validates environment variables using Zod at startup.
5. **Independent TypeScript Configs**: `client/` uses bundler module resolution for Vite, while `server/` uses `NodeNext` for Node.js ESM compatibility.
6. **Cookie-Based JWT Auth + Refresh Rotation**: Access tokens (short-lived) and refresh tokens (DB-backed SHA-256 hashes) are issued exclusively via HTTP-only cookies with `HS256` algorithm enforcement.
7. **CSRF Defense**: State-changing routes validate `Origin` (falling back to `Referer`) against `CSRF_TRUSTED_ORIGINS` independently of CORS.
8. **Fail-Closed Production Startup**: In production, `server.ts` exits if MongoDB fails to connect, and `env.ts` rejects missing, weak, duplicate, or placeholder JWT secrets and requires `COOKIE_SECURE=true`.
