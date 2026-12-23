# Testing Guide

## Unit & API Tests
Runs Vitest + React Testing Library (`client`) and Vitest + Supertest (`server`):

```bash
npm test
npm run test:client
npm run test:server
```

Server unit tests mock MongoDB repositories and the external Gemini provider so they run quickly without network dependencies.

## End-to-End Browser Tests (Playwright)
Install Chromium once if not already present:

```bash
npx playwright install chromium
```

Run the acceptance suite (automatically starts frontend & backend using existing `.env`):

```bash
npm run test:e2e
```

Screenshots are saved to `screenshots/`.

## Quality Gates

```bash
npm run typecheck
npm run lint
npm run build
```
