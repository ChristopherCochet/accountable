# Plan: building the Accountable MVP

How we get from `docs/changes/mvp/intent.md` (what and why) and `docs/spec.md` (requirements and design) to a working app. If this plan and the spec disagree, the spec wins.

In short: a React app in the browser talks to a FastAPI backend, which keeps everything in one SQLite file. No app code exists yet, so nearly every file below is new.

## 1. Files that change

The number in the last column is the phase that first creates the file. Later phases add to it.

### Project root

| File | What it's for | Phase |
| --- | --- | --- |
| `package.json`, `package-lock.json` | The commands (`dev`, `test`, `check`, `seed`, and `types` from phase 3), with `frontend/` as a workspace | 1 |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12, backend libraries, Ruff, pytest and Alembic settings | 1 |
| `playwright.config.ts` | End-to-end setup: installed Chrome, own ports, own database | 1 |

### Backend (`backend/`)

| File | What it's for | Phase |
| --- | --- | --- |
| `app/main.py` | Starts the app, connects the routers, turns errors into short messages | 1 |
| `app/config.py` | Database path and "today", both replaceable in tests | 1 |
| `app/db.py` | The four tables, constraints, indexes and transactions | 2 |
| `migrations/` | Alembic: the first migration creates the tables. They run when the backend starts. | 2 |
| `app/rules.py` | Stages, probabilities, open, late, expected revenue | 2 |
| `app/features/<area>/repository.py` | All the queries for organizations, contacts, deals and activities | 2 |
| `app/seed.py` | Sample data, dated relative to today | 2 |
| `app/features/<area>/` | `router.py`, `service.py`, `schemas.py` for `organizations` (3), `contacts` (4), `deals` (5), `activities` (6), `dashboard` (8) | 3 to 8 |
| `app/deletes.py` | Counts what a delete would remove, for the confirm dialog | 3 |
| `tests/` | pytest files, listed under Proof | 1 onward |

### Frontend (`frontend/`)

| File | What it's for | Phase |
| --- | --- | --- |
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js` | Setup, including the `/api` proxy to the backend | 1 |
| `src/main.tsx`, `src/App.tsx` | Start-up and page routes | 1 |
| `src/theme/` | Brand colors and fonts, used as the Tailwind theme | 1 |
| `src/components/Layout.tsx` | Slim sidebar and page frame | 1 |
| `src/api/` | `client.ts` (1), then `queryKeys.ts` and `schema.ts`, the types generated from the backend (3) | 1 onward |
| `src/rules.ts`, `src/format.ts` | The same rules as the backend; money and date text | 3 (stage rules in 5) |
| `src/components/` shared parts | `DataTable`, `FormPanel`, `ConfirmDelete`, `Toast`, `EmptyState`, `Loading` | 3 |
| `src/features/<area>/` | List and detail pages, forms and data hooks: organizations (3), contacts (4), deals (5) | 3 to 5 |
| `src/features/activities/` | `Timeline.tsx`, `ActivityForm.tsx` | 6 |
| `src/features/pipeline/` | Board, column, card, and `board.ts` for the ordering and totals logic | 7 |
| `src/features/dashboard/` | River, line chart, bar chart, follow-ups, recent activity | 8 |

### Tests shared by both sides

| File | What it's for | Phase |
| --- | --- | --- |
| `e2e/` | Playwright tests, listed under Proof | 1 onward |
| `shared/rule-cases.json` | One list of example deals with the expected answers. pytest and Vitest both read it, so the two copies of the rules can't drift apart. | 2 |

### Existing files

- `docs/STATUS.md`: updated at the end of every phase and whenever a decision is made. Phase 1 adds what to install, and how to start, stop and reset the app.
- `docs/spec.md`: only if a decision changes.
- `.gitignore`: already covers the database, `node_modules` and test output. Change only if something slips through.
- `README.md`, `docs/changes/mvp/intent.md`, `docs/mockups/`, `course/` and `community_contributions/`: not touched.

## 2. Order of work

Nine phases, matching the build order in the spec. Each one leaves the app working, and the next starts only when the phase meets the "Before a build step is done" checks in the spec.

Under each phase are the requirements it meets. **C1 to C9** are the success criteria in the intent, and **D1 to D16** are the numbered decisions in the spec. "(part)" means a later phase finishes it.

### Phase 1. Skeleton

**Builds:** Both apps, all four commands (`seed` is filled in by phase 2), sidebar with the logo, brand colors and fonts, run instructions, one test of each kind. Also a short throwaway trial of dragging cards between columns, to settle the library early.

**Done when:** `npm run dev` shows the branded frame with data from a health check. `npm test` and `npm run check` pass.

**Requirements met:**

- C1 (part): one documented command starts the app and it opens in a browser
- C7 (part): brand frame, colors and fonts
- C9 (part): the automated test run exists
- D1: fonts ship with the app, so they work offline
- D13: Python pinned to 3.12
- D14: the commands work on Mac, Linux and Windows

### Phase 2. Data layer

**Builds:** All four tables, the first migration, rules, repositories, sample data, `npm run seed`

**Done when:** A new database fills itself. Data survives a restart. `npm run seed` resets it.

**Requirements met:**

- C1 (part): sample data is there on first start
- C2 (part): changes are kept after a restart, and the reset command works
- Intent, sample data: realistic records, dated relative to today
- D5: the usual probability for each stage
- Spec: the database can be changed later without losing data
- D12: tests use their own data and database

### Phase 3. Organizations

**Builds:** API, table, form, delete dialog, detail page. Builds the shared parts that contacts and deals reuse, including the generated data types.

**Done when:** You can add, find, sort, edit and delete an organization, and it's still there after a reload.

**Requirements met:**

- C2 (part): add, search, sort, edit and delete organizations. Deleting asks first and lists what goes with it.
- C3 (part): the organization page, without its linked records yet
- D16: search and sort run in the browser

### Phase 4. Contacts

**Builds:** Same pattern, plus the status filter and a log entry when the status changes

**Done when:** Filtering works, and a status change writes its entry.

**Requirements met:**

- C2 (part): the same actions for contacts. Deleting one keeps its deals.
- C3 (part): filter by status, and links between contacts and organizations
- C5 (part): a status change writes its entry (shown from phase 6)
- D6: every contact belongs to an organization

### Phase 5. Deals

**Builds:** Same pattern, plus stage rules, late marking, main contact check, reopened deals and the stage filter

**Done when:** Changing the stage in the form sets the probability, writes its entry and puts the deal at the top of its column.

**Requirements met:**

- C2 (part): the same actions for deals, so all three tables are covered
- C3: every record page now shows its linked records
- C4 (part): late deals stand out in the table
- C5 (part): a stage change writes its entry (shown from phase 6)
- D4: close date set on Won and Lost
- D5: probability follows the stage, and is fixed on Won and Lost
- D7: the main contact belongs to the same organization
- D10: a deal whose stage changes without dragging goes to the top
- D11: money shows its currency

### Phase 6. Activities and timelines

**Builds:** Log, edit and delete activities, follow-ups, all three timelines

**Done when:** Logged activities and system entries show newest first on all three detail pages.

**Requirements met:**

- C5 (part): activities, follow-ups and stage changes show in timelines, newest first
- Intent: log, edit and delete notes, calls and emails, with a follow-up date
- D2: system entries for stage and status changes, which can't be edited
- D8: what a contact's timeline includes

### Phase 7. Pipeline

**Builds:** Board, dragging, instant totals, add in a column, 90-day limit on Won and Lost

**Done when:** A card dropped anywhere stays there after a reload, and a failed save puts it back.

**Requirements met:**

- C4: drag between and within columns, the order is kept, totals change at once, add a deal in a column, late cards stand out
- Spec: clicking a card opens the deal
- D9 (part): the board totals follow the shared rules
- D15: columns shrink, then the board scrolls sideways
- Spec: Won and Lost show the last 90 days

### Phase 8. Dashboard

**Builds:** Endpoint, river, two charts, follow-ups, recent activity

**Done when:** The figures match the data and change when a deal is won or a follow-up is done.

**Requirements met:**

- C1: the app opens on the dashboard, with sample data on every screen
- C5: follow-ups show as upcoming or overdue until marked done
- C6: the figures match the data and reflect a won deal or a new follow-up
- C7 (part): line chart, bar chart and the pipeline river
- D3: how the funnel counts each stage
- D9: a test checks the board and dashboard totals agree
- D11: short money figures on chart axes

### Phase 9. Polish and sign-off

**Builds:** Empty and loading states, keyboard and contrast check, full test run, walkthrough of every screen

**Done when:** Every success criterion is checked off, and you've clicked through it and are happy.

**Requirements met:**

- C2: every table action survives a refresh and a restart, and reset brings back the sample data
- C7: every screen follows the brand
- C8: used end to end in a real browser, with no console errors
- C9: the tests pass and you confirm it works and feels right
- C1: the run instructions work when followed from a fresh copy
- Intent, constraints: works with no internet

### Where each success criterion is finished

| Criterion | Worked on in phases | Finished in |
| --- | --- | --- |
| C1 Starts with one command, with sample data | 1, 2, 8 | 8 |
| C2 Add, search, sort, edit, delete, reset | 2, 3, 4, 5, 9 | 9 |
| C3 Status filter and linked records | 3, 4, 5 | 5 |
| C4 Pipeline board | 5, 7 | 7 |
| C5 Activities and follow-ups | 4, 5, 6, 8 | 8 |
| C6 Dashboard figures | 8 | 8 |
| C7 Looks right and follows the brand | 1, 8, 9 | 9 |
| C8 Used end to end in a browser | 9 | 9 |
| C9 Tests pass and you confirm it | 1, 9 | 9 |

**Why this order**

- The activity table and its queries come in phase 2, because phases 4 and 5 already write entries. Phase 6 adds the screens that show them.
- Organizations come before contacts and deals, because both need one.
- The organization page is built in phase 3 without its linked records. Phase 4 adds its contacts, phase 5 its deals and phase 6 its timeline, each with its checks in `organizations.spec.ts`.
- The dashboard comes last because it adds up everything else.

**Patterns used** (the spec says more about each):

- **Back end:** repository, service layer with one transaction per change, dependency injection, central error handling.
- **Front end:** custom hooks, a query key factory, one shared `DataTable` and form panel, and optimistic update on the board (move first, undo if the save fails).

## 3. Risks

| Risk | How likely | What we do about it |
| --- | --- | --- |
| **Dragging is fiddly.** Moving between columns, dropping into an empty column, and keyboard dragging are where boards usually break. | High | Try it in phase 1. Keep the ordering logic in `board.ts`, separate from the screen, so it can be tested without a browser. Check in the trial that a click opens the deal and a drag doesn't. |
| **Hidden deals upset the order.** Won and Lost hide older deals, so the place you see isn't the place that's saved. | High | One clear rule: a card goes directly before the visible card below it. If there is none, it goes directly after the last visible card. Tested on its own. |
| **A later database change loses data**, or SQLite can't alter a table. | Medium | Alembic migrations from the start, in its mode that rebuilds SQLite tables when needed. A test checks the migrations match the tables. |
| **The rules exist twice**, in Python and TypeScript, and could drift apart. | Medium | Both sides are tested against `shared/rule-cases.json`. An end-to-end test compares board and dashboard totals. |
| **Dates break tests.** "Late", "this month" and "last 90 days" all depend on today, and midnight or a month end can cause odd failures. | Medium | "Today" comes from one place in the backend and can be fixed in tests. Fixed dates in unit tests. |
| **Fast clicks overlap.** Two quick drags could save in the wrong order. | Medium | Send moves one at a time, and refresh from the server after the last one. |
| **Resetting while the app is running.** Windows won't delete an open database file. | Medium | `npm run seed` empties and refills the tables in one transaction. It doesn't delete the file. |
| **It only gets tested on Linux.** The intent promises Mac and Windows too. | Medium | No shell-specific commands. Before sign-off, run it once on a Mac and a Windows computer, or record that it wasn't done. |
| **The first start needs the internet**, to install the libraries and Python 3.12. After that it works offline. | Certain | Say so clearly in the run steps: `npm install` once, then `npm run dev`. |
| **The dashboard looks flat** compared with the mockup. | Low | Build it side by side with `final-dashboard.png`, and check at 1440, 1280 and 1024 px. |

### Questions settled

Decided on 2026-12-27. The spec has the details.

1. **Install step:** a one-time `npm install` comes before the one command, `npm run dev`.
2. **Delete button:** the darker Raspberry, `#C01F48`, with white text.
3. **Reopened deals:** a deal moved out of Won or Lost keeps its close date, and the edit form opens so a new one can be picked.

## 4. Proof

`npm test` runs all three groups below and fails if any test fails. The tests use their own database and ports, so your data is never touched.

### Backend unit tests (pytest)

| File in `backend/tests/` | What it proves | Phase |
| --- | --- | --- |
| `test_health.py` | The backend starts and answers | 1 |
| `test_rules.py` | Default probability per stage, open, late (yesterday, today, tomorrow), expected revenue, all from the shared cases | 2 |
| `test_db.py` | The database refuses bad data: an activity on both or neither record, an unknown stage, a probability of 101. Data is still there after closing and reopening the file. The migrations produce the same tables as `db.py`. | 2 |
| `test_seed.py` | Right counts, all stages and statuses used, at least 3 late deals, 3 overdue follow-ups and 6 due in the next 2 weeks, no more than two months without a win, checked for several different "today" dates. Reset wipes earlier changes. | 2 |
| `test_organizations.py` | Add, list, edit, delete. Duplicate name refused whatever the case (`409`). Website rules. Spaces are trimmed, and a name of only spaces is refused. Deleting removes its contacts, deals and activities. | 3 |
| `test_delete_impact.py` | The counts shown before a delete match what is actually deleted | 3, then 4 and 5 |
| `test_contacts.py` | Add, list, filter, edit, delete. A status change writes one entry, and saving without a change writes none. Deleting keeps the deals and clears their main contact. Moving organization clears it too. | 4 |
| `test_deals.py` | Add, list, edit, delete. Main contact from another organization refused (`422`). A stage change sets probability, writes an entry and goes to the top. A typed probability is kept until the stage changes, and refused on Won and Lost. Close date set to today on Won and Lost, and kept when the deal is reopened. | 5 |
| `test_activities.py` | Log, edit, delete, mark done and not done. "Done" without a follow-up date refused. System entries can't be created, edited or deleted by a user. | 6 |
| `test_timelines.py` | The right entries, newest first, for an organization, a contact and a deal | 6 |
| `test_move.py` | Top, middle, bottom, empty column, same column up and down. Positions stay 0, 1, 2 with no gaps. A move within a column writes no entry. A failure halfway changes nothing. | 7 |
| `test_dashboard.py` | Every figure against a small hand-worked example, including empty months, year end and an empty database | 8 |

Every API file with text fields also checks that spaces are trimmed and required text can't be only spaces.

Each API file also covers "not found" (`404`) and invalid input (`422`).

### Frontend unit tests (Vitest)

| File, next to its code in `frontend/src/` | What it proves | Phase |
| --- | --- | --- |
| `App.test.tsx` | The five sections show and link correctly | 1 |
| `format.test.ts` | `$48,000 USD`, `$48k`, dates and "2 hours ago" | 3 |
| `components/DataTable.test.tsx` | Search, sort up and down (numbers and dates as well as text), empty state | 3 |
| `components/ConfirmDelete.test.tsx` | Lists what goes with the record. Cancel deletes nothing. | 3 |
| Form tests, one per form | Required fields (only spaces doesn't count), trimming, limits and formats, message next to the field, typed text kept after a failed save | 3 to 6 |
| `rules.test.ts` | The same shared cases as the backend | 5 |
| `features/activities/Timeline.test.tsx` | Newest first. System entries have no actions. | 6 |
| `features/pipeline/board.test.ts` | Order and totals after a move, the 90-day limit, and drops into a column with hidden deals | 7 |
| `features/dashboard/River.test.tsx` | Heights match the values, including zero | 8 |

### End-to-end tests (Playwright, installed Chrome)

Every test fails on a browser console error, or on any request to an outside server. The one test that causes a failed save on purpose allows only that error.

| File in `e2e/` | What it proves | Success criterion | Phase |
| --- | --- | --- | --- |
| `start.spec.ts` | The app opens on the dashboard, and every section shows sample data | 1 | 1, finished in 8 |
| `organizations.spec.ts` | Add, search, sort, edit, delete with the right warning, reload. Click a row to open its page, then edit and delete from there. | 2, 3 | 3 |
| `contacts.spec.ts` | The same, including from the record's page, plus the status filter and links to the organization and deals | 2, 3 | 4 |
| `deals.spec.ts` | The same, including from the record's page, plus the stage filter, late badge and linked records | 2, 3 | 5 |
| `activities.spec.ts` | Log an activity with a follow-up, see it first in the timeline, edit it, tick its follow-up as done and undo it, delete it. Stage and status changes appear by themselves. | 5 | 6 |
| `pipeline.spec.ts` | Drag to another column and within one, by mouse and by keyboard. Totals change before the server answers. Order, stage and probability are right after a reload and in the Deals table. Add in a column. Clicking a card, or pressing Enter on it, opens the deal, and dragging doesn't. Late cards stand out. A failed save puts the card back. Reopening a won deal opens its edit form. "See all" opens the filtered list. | 4 | 7 |
| `dashboard.spec.ts` | Winning a deal changes the figures and charts. A new follow-up appears, and goes when marked done. The overdue count is right and drops when an overdue one is done. Open totals match the board. | 5, 6 | 8 |
| `reset.spec.ts` | A change survives a restart, and `npm run seed` brings the sample data back | 2 | 9 |
| `screens.spec.ts` | Takes a screenshot of every screen at 1440, 1280 and 1024 px, for the check by eye | 7 | 9 |

### Checks by hand

Tests can't prove these, and the MVP isn't done without them.

- **Look and feel (criterion 7):** every screen compared with the brand and the final mockups.
- **Full walkthrough (criterion 8):** every section and action in a real browser, with the console open.
- **Offline:** the app used with the network off.
- **Speed:** with the sample data, each page shows its content within about a second.
- **Run instructions:** the steps in `docs/STATUS.md` followed one by one from a fresh copy.
- **Owner's click-through (criterion 9):** you use it yourself and say it works and feels right.
