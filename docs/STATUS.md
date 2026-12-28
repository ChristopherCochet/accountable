# Status

**Phase:** MVP built, all nine phases (branch `mvp`). Waiting for the owner's click-through.

## Running the app

Install these first: [Node.js](https://nodejs.org) 24 or later, [uv](https://docs.astral.sh/uv/) and Google Chrome (only the tests need Chrome). To run `npm run check`, also install [gitleaks](https://github.com/gitleaks/gitleaks).

Once, after getting the code (needs the internet):

```
npm install
```

Then, every time:

```
npm run dev
```

Wait for the line `Application startup complete`, then open http://localhost:5173. The first start also fetches Python 3.12 and the backend libraries, so it needs the internet too. After that the app works offline.

- **Stop:** press `Ctrl+C` in the terminal.
- **Reset to the sample data:** `npm run seed` (this removes your changes).
- **Tests:** `npm test`. **All checks and tests:** `npm run check` (`npm run check:quick` skips the browser tests). **Fix formatting:** `npm run format`. None of them touches your data.

## Done

- Build phases 1 to 9 of `docs/changes/mvp/plan.md`: skeleton, data layer, organizations, contacts, deals, activities and timelines, pipeline, dashboard, polish.
- Tests: 84 backend (pytest), 105 frontend (Vitest), 30 end to end (Playwright). Unit test coverage: backend 98%, frontend 88% to 95%. `npm run check` passes.
- Run instructions followed from a fresh copy. Each section loaded in under a second, with no console errors and no requests to outside servers.
- Screens checked by eye at 1440, 1280 and 1024 px. `npm test` saves the pictures in `screenshots/`.

## How the code is laid out

The React app in `frontend/` calls the FastAPI backend in `backend/` under `/api`, and the backend keeps everything in one SQLite file.

- Backend: each area in `app/features/` has a router (HTTP), a service (rules) and a repository (queries). Each request is one database transaction.
- Frontend: each area in `src/features/` has its pages, forms and data hooks. Shared parts are in `src/components/`.
- The business rules are in `rules.py` and `rules.ts`, both tested against `shared/rule-cases.json`.

## Success criteria

| # | Criterion | Proof |
| --- | --- | --- |
| 1 | One command, sample data | `start.spec.ts`, fresh-copy run |
| 2 | Add, search, sort, edit, delete, reset | `organizations`, `contacts`, `deals`, `reset` specs |
| 3 | Status filter, linked records | `contacts.spec.ts`, `deals.spec.ts` |
| 4 | Pipeline board | `pipeline.spec.ts`, `board.test.ts`, `test_move.py` |
| 5 | Activities and follow-ups | `activities.spec.ts`, `dashboard.spec.ts` |
| 6 | Dashboard figures | `test_dashboard.py`, `dashboard.spec.ts` |
| 7 | Follows the brand | Check by eye, plus contrast checks in `screens.spec.ts`. Owner to confirm. |
| 8 | Used end to end in a browser | Automated tests, plus a scripted walkthrough on 2026-12-28 using `npm run dev` (with restart and reset) and screenshots checked by eye. No console errors. A person has not done it yet. |
| 9 | Tests pass and the owner confirms | Tests pass. Owner's click-through still to do. |

## Planning, done earlier

- Intent interviewed and clarified in `docs/changes/mvp/intent.md`:
  - MVP is a demo and learning build for one user.
  - Deleting an organization removes its contacts, deals and activities. Deleting a contact keeps its deals and clears their main contact.
  - Contact status changes are logged in the timeline, like deal stage changes.
  - A deal needs an organization. Won is 100%, Lost is 0%, and neither is open pipeline.
  - A late deal is one that is not Won or Lost and past its close date.
  - Organization pages show a combined activity timeline.
  - Sample data dates are relative to today.
  - Done means automated tests pass and the owner's browser click-through confirms it.
- Requirements and design written in `docs/spec.md`, with 16 concerns listed at the top. The recommended call on each was accepted, and the design follows them.
- Quality and validation section added to `docs/spec.md`: field rules, the quality bar, and the checks before a step or the MVP is done.
- Three design mockups of the dashboard and pipeline in `docs/mockups/` (A Day sheet, B Chart room, C River), each as HTML with a screenshot beside it. Static, with made-up data.
- Design direction chosen: C's dashboard with B's pipeline board, sharing C's sidebar. Mocked up as `final-dashboard` and `final-pipeline` in `docs/mockups/`, and `docs/spec.md` follows it.
- Build plan written in `docs/changes/mvp/plan.md`: files that change, nine phases, risks and proof (the tests).

## Decisions

The main choices so far, newest first. Details are in `docs/spec.md`.

- **2026-12-28, CI:** GitHub Actions scans for secrets, then runs `npm run check` on every push, with the runner's Google Chrome and no secrets. Playwright writes an HTML report only in CI, so a failed run has one to upload. Not yet run on GitHub.
- **2026-12-28, hooks:** lefthook runs the pre-commit checks without tests. Claude Code runs `npm run check:quick` when it finishes a turn, blocking once and then only warning. Edits to `.env` files are blocked, even if that hook crashes (`onFailure`), as is any shell command naming one, because a command can edit a file in too many ways to tell apart.
- **2026-12-28, one check command:** `npm run check` runs formatting, lint, complexity (15 at most), types, secrets and all tests with 80% unit coverage. Coverage is measured on statements, branches, functions and lines, for backend and frontend separately.
- **2026-12-28, scrolling lists:** the accessibility rule on `tabIndex` also allows `region`, so the dashboard's scrolling lists can take keyboard focus.
- **2026-12-28, secrets scan:** the files on disk are scanned with the root `.env` allowed. The git history is scanned with no exceptions, so a committed `.env` is caught.
- **2026-12-28, coding standards:** `docs/STANDARDS.md` sets how code is written, and `AGENTS.md` points to it.
- **2026-12-28, docs layout:** `docs/spec.md` describes the whole product as it stands and is read first. Each change keeps its intent and plan in `docs/changes/<branch name>/`, and only the current change's folder is read. Review flags code the spec doesn't describe.
- **2026-12-28, organization names:** the backend ignores upper and lower case for accented letters too. SQLite's own rule only covers A to Z and stays as a safety net.
- **2026-12-28, typed close dates:** changing a deal's stage in the form keeps a close date you typed. Only moving to Won or Lost fills in today.
- **2026-12-28, review policy:** `docs/REVIEW.md` sets what a review checks and what blocks a merge. `spec.md` is what changes are checked against.
- **2026-12-28, top fives:** the dashboard ranks the biggest won deals and the organizations with the most won value, over all time.
- **2026-12-28, funnel conversion:** each stage shows the share of the previous stage's value that reached it.
- **2026-12-28, interactive dashboard:** hovering the river or a chart shows the details, and the follow-ups and recent activity lists scroll. No backend change.
- **2026-12-27, test command:** `npm test` runs all three groups even when one fails, and fails if any test fails. No automatic retries, so a flaky test shows up as a failure. A forgotten `.only` also fails the run.
- **2026-12-27, library versions:** TypeScript 5.9 (the type generator and linter don't support 7 yet) and TanStack Table 8.
- **2026-12-27, table layout:** long emails wrap before the `@`, so tables fit at 1024 px.
- **2026-12-27, chart colors:** as in the chosen mockup (Cerulean line, Sea Green bars).
- **2026-12-27, accessibility check:** `@axe-core/playwright` checks contrast and labels on every screen.
- **2026-12-27, end-to-end stability:** Chrome runs with `--disable-dev-shm-usage` and the test server has its own Vite cache, so tests can run beside `npm run dev`.
- **2026-12-27, design patterns:** added dependency injection, central error handling, custom hooks, a query key factory and a shared data table. Forms share only the outer panel, not a config-driven form.
- **2026-12-27, pipeline cards:** clicking a card opens the deal and dragging moves it. By keyboard, Space picks up and drops, Enter opens.
- **2026-12-27, code layout:** code is grouped by business area (`features/`), with the same layers inside each.
- **2026-12-27, database changes:** Alembic migrations from phase 2, so later changes keep the data.
- **2026-12-27, data types:** the frontend's types are generated from the backend's API, from phase 3.
- **2026-12-27, run instructions:** they go in this file, as the tech stack says (not a separate `docs/RUNNING.md`). Written in phase 1, checked in phase 9.
- **2026-12-27, dashboard figures:** the dashboard's figures are those in the chosen mockup (open pipeline, expected revenue, revenue and deals won this month), plus an overdue count on the follow-ups panel. No year-to-date totals, open deal count or tiles.
- **2026-12-27, build plan:** nine phases, as laid out in `docs/changes/mvp/plan.md`.
- **2026-12-27, install step:** a one-time `npm install`, then `npm run dev` is the one command.
- **2026-12-27, Delete button:** the darker Raspberry, `#C01F48`, with white text.
- **2026-12-27, reopened deals:** a deal moved out of Won or Lost keeps its close date, and the edit form opens so a new one can be picked.
- **2026-12-27, status doc:** every decision worth keeping is recorded here when it's made.
- **2026-12-27, sample data:** about 20 won deals (42 deals in all), so the monthly charts look less spiky.
- **2026-12-27, Won and Lost columns:** the board shows only the last 90 days, with a link to the rest in the Deals table.
- **2026-12-27, late and overdue badges:** a darker Raspberry, `#C01F48`, so small text is easy to read.
- **2026-12-27, design:** mockup C's dashboard and sidebar with mockup B's pipeline board.
- **2026-12-27, river chart:** our own small SVG component, because chart libraries don't offer that shape.
- **2026-12-27, styling:** Tailwind CSS, with the brand tokens as its theme.
- **2026-12-27, database:** stay with SQLite for the MVP. Move to Supabase (Postgres) when more people join or the app goes online.
- **2026-12-27, field rules:** deals need a close date, and organization names are unique ignoring upper and lower case.
- **2026-12-27, spec concerns:** the recommended call on all 16 was accepted.

## Next

- Owner's click-through: `npm run dev`, then use every section.

## Open

- Not run on a Mac or Windows computer.
- Not tried with the network switched off. The browser tests fail on any outside request.
- In this Codespace, a Chrome tab occasionally crashes during a browser test (`Target crashed`), including once with no other session running. The cause is unknown, and repeat runs did not reproduce it. Run `npm test` again if it happens.
- Sign-in, several users and a record of who did what are for a later intent.
