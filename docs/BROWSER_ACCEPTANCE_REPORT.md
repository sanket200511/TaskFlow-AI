# Browser Acceptance Report

## Environment
- **Date:** 2026-12-23
- **Browser:** Playwright Chromium `161.0.8219.4` (playwright v1260, headless)
- **Frontend:** Vite dev server (`http://localhost:5173`)
- **Backend:** Express API (`http://localhost:5000`) connected to MongoDB Atlas (`taskflow_ai`)
- **AI Mode:** Verified live with `gemini-3.5-flash-lite` (`source: "gemini"`, `200 OK`). Earlier run used deterministic fallback (`source: "fallback"`) when `gemini-3.8-flash` timed out.

## Automated Playwright Execution
- **Suite:** `e2e/acceptance.spec.ts`
- **Command:** `npm run test:e2e`
- **Result:** **1 passed (42.5s)**, test duration **27.7s**

### Scenarios Verified (Automated)
1. Unauthenticated access to `/` redirects to `/login`.
2. User registration via `/register` redirects to Dashboard (`/`).
3. Session persists across full page reload (`HTTP-only` cookie).
4. Category creation (`Engineering`) persists in MongoDB Atlas.
5. Task creation (`Ship TaskFlow AI`) persists in MongoDB Atlas.
6. Kanban Board renders persisted task in **To Do**.
7. Calendar renders and navigates Next/Previous month.
8. AI Assistant task breakdown renders subtasks with explicit `Source:` label.
9. Profile & Settings page renders authenticated user details.
10. Dashboard renders live MongoDB-backed KPIs and Recharts visualizations.
11. Responsive viewports: Tablet (`768×1024`) and Mobile (`390×844`) — zero horizontal overflow.
12. Logout clears session and redirects to `/login`.
13. Console errors check: zero unexpected errors.

## Screenshots Captured
All screenshots are genuine captures from the running application saved in `screenshots/`:
- `01-login.png`
- `02-dashboard.png`
- `03-task-management.png`
- `04-kanban.png`
- `05-calendar.png`
- `06-categories.png`
- `07-ai-assistant.png`
- `08-settings.png`
- `09-mobile-dashboard.png`

## Unresolved Limitations
- *(Historical note)* Initial acceptance run timed out on `gemini-3.8-flash`; resolved by switching `GEMINI_MODEL` to `gemini-3.5-flash-lite` (`5fb9ce7`). Deterministic fallback remains active if the provider is unavailable.
- Transitive `npm audit` findings remain unforced to avoid breaking major upgrades (`mongoose@9`, `vitest@5`, `zod@4`).
