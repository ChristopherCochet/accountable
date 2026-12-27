# Plan: building the Accountable MVP

How we get from `docs/intent.md` (what and why) and `docs/spec.md` (requirements and design) to a working app. If this plan and the spec disagree, the spec wins.

In short: a React app in the browser talks to a FastAPI backend, which keeps everything in one SQLite file. No app code exists yet, so nearly every file below is new.

## 1. Files that change

The number in the last column is the phase that first creates the file. Later phases add to it.

### Project root

| File | What it's for | Phase |
| --- | --- | --- |
| `package.json`, `package-lock.json` | The commands (`dev`, `test`, `check`, `seed`), with `frontend/` as a workspace | 1 |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12, backend libraries, Ruff and pytest settings | 1 |
| `playwright.config.ts` | End-to-end setup: installed Chrome, own ports, own database | 1 |

### Backend (`backend/`)

| File | What it's for | Phase |
| --- | --- | --- |
| `app/main.py` | Starts the app, connects the routers, turns errors into short messages | 1 |
| `app/config.py` | Database path and "today", both replaceable in tests | 1 |
| `app/db.py` | The four tables, constraints, indexes, transactions, create-if-missing | 2 |
| `app/rules.py` | Stages, probabilities, open, late, expected revenue | 2 |
| `app/repositories/` | `organizations.py`, `contacts.py`, `deals.py`, `activities.py`: all the queries | 2 |
| `app/seed.py` | Sample data, dated relative to today | 2 |
| `app/schemas/`, `app/routers/`, `app/services/` | One file each per area: `organizations` (3), `contacts` (4), `deals` (5), `activities` (6), `dashboard` (8) | 3 to 8 |
| `app/services/deletes.py` | Counts what a delete would remove, for the confirm dialog | 3 |
| `tests/` | pytest files, listed under Proof | 1 onward |

### Frontend (`frontend/`)

| File | What it's for | Phase |
| --- | --- | --- |
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js` | Setup, including the `/api` proxy to the backend | 1 |
| `src/main.tsx`, `src/App.tsx` | Start-up and page routes | 1 |
| `src/theme/` | Brand colors and fonts, used as the Tailwind theme | 1 |
| `src/components/Layout.tsx` | Slim sidebar and page frame | 1 |
| `src/api/` | `client.ts`, then one file of data hooks per area | 1 onward |
| `src/rules.ts`, `src/format.ts` | The same rules as the backend; money and date text | 3 (stage rules in 5) |
| `src/components/` shared parts | `DataTable`, `FormPanel`, `ConfirmDelete`, `Toast`, `EmptyState`, `Loading` | 3 |
| `src/pages/` lists and detail pages | Organizations (3), Contacts (4), Deals (5) | 3 to 5 |
| `src/components/Timeline.tsx`, `ActivityForm.tsx` | Timeline and "Log activity" | 6 |
| `src/pages/Pipeline.tsx`, `src/components/pipeline/` | Board, column, card, and `board.ts` for the ordering and totals logic | 7 |
| `src/pages/Dashboard.tsx`, `src/components/dashboard/` | River, line chart, bar chart, follow-ups, recent activity | 8 |

### Tests shared by both sides

| File | What it's for | Phase |
| --- | --- | --- |
| `e2e/` | Playwright tests, listed under Proof | 1 onward |
| `shared/rule-cases.json` | One list of example deals with the expected answers. pytest and Vitest both read it, so the two copies of the rules can't drift apart. | 2 |

### Existing files

- `docs/STATUS.md`: updated at the end of every phase and whenever a decision is made. Phase 1 adds how to run the app.
- `docs/spec.md`: only if a decision changes.
- `.gitignore`: already covers the database, `node_modules` and test output. Change only if something slips through.
- `README.md`, `docs/intent.md`, `docs/mockups/`, `course/` and `community_contributions/`: not touched.

## 2. Order of work

Nine phases, matching the build order in the spec. Each one leaves the app working, and the next starts only when the phase meets the "Before a build step is done" checks in the spec.

| Phase | What gets built | Done when |
| --- | --- | --- |
| **1. Skeleton** | Both apps, all four commands (`seed` is filled in by phase 2), sidebar, brand colors and fonts, one test of each kind. Also a short throwaway trial of dragging cards between columns, to settle the library early. | `npm run dev` shows the branded frame with data from a health check. `npm test` and `npm run check` pass. |
| **2. Data layer** | All four tables, rules, repositories, sample data, `npm run seed` | A new database fills itself. Data survives a restart. `npm run seed` resets it. |
| **3. Organizations** | API, table, form, delete dialog, detail page. Builds the shared parts that contacts and deals reuse. | You can add, find, sort, edit and delete an organization, and it's still there after a reload. |
| **4. Contacts** | Same pattern, plus the status filter and a log entry when the status changes | Filtering works, and a status change writes its entry. |
| **5. Deals** | Same pattern, plus stage rules, late marking, main contact check, reopened deals and the stage filter | Changing the stage in the form sets the probability, writes its entry and puts the deal at the top of its column. |
| **6. Activities and timelines** | Log, edit and delete activities, follow-ups, all three timelines | Logged activities and system entries show newest first on all three detail pages. |
| **7. Pipeline** | Board, dragging, instant totals, add in a column, 90-day limit on Won and Lost | A card dropped anywhere stays there after a reload, and a failed save puts it back. |
| **8. Dashboard** | Endpoint, river, two charts, follow-ups, recent activity | The figures match the data and change when a deal is won or a follow-up is done. |
| **9. Polish and sign-off** | Empty and loading states, keyboard and contrast check, full test run, walkthrough of every screen | Every success criterion is checked off, and you've clicked through it and are happy. |

**Why this order**

- The activity table and its queries come in phase 2, because phases 4 and 5 already write entries. Phase 6 adds the screens that show them.
- Organizations come before contacts and deals, because both need one.
- The dashboard comes last because it adds up everything else.

**Patterns used:** repository (queries in one place), service layer with one transaction per change, and optimistic update on the board (move first, undo if the save fails).

## 3. Risks

| Risk | How likely | What we do about it |
| --- | --- | --- |
| **Dragging is fiddly.** Moving between columns, dropping into an empty column, and keyboard dragging are where boards usually break. | High | Try it in phase 1. Keep the ordering logic in `board.ts`, separate from the screen, so it can be tested without a browser. |
| **Hidden deals upset the order.** Won and Lost hide older deals, so the place you see isn't the place that's saved. | High | One clear rule: a card goes directly before the visible card below it. If there is none, it goes directly after the last visible card. Tested on its own. |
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
| `test_db.py` | The database refuses bad data: an activity on both or neither record, an unknown stage, a probability of 101. Data is still there after closing and reopening the file. | 2 |
| `test_seed.py` | Right counts, all stages and statuses used, at least 3 late deals and 3 overdue follow-ups, no more than two months without a win, checked for several different "today" dates. Reset wipes earlier changes. | 2 |
| `test_organizations.py` | Add, list, edit, delete. Duplicate name refused whatever the case (`409`). Website rules. Deleting removes its contacts, deals and activities. | 3 |
| `test_delete_impact.py` | The counts shown before a delete match what is actually deleted | 3, then 4 and 5 |
| `test_contacts.py` | Add, list, filter, edit, delete. A status change writes one entry, and saving without a change writes none. Deleting keeps the deals and clears their main contact. Moving organization clears it too. | 4 |
| `test_deals.py` | Add, list, edit, delete. Main contact from another organization refused (`422`). A stage change sets probability, writes an entry and goes to the top. A typed probability is kept until the stage changes, and refused on Won and Lost. Close date set to today on Won and Lost, and kept when the deal is reopened. | 5 |
| `test_activities.py` | Log, edit, delete, mark done and not done. "Done" without a follow-up date refused. System entries can't be created, edited or deleted by a user. | 6 |
| `test_timelines.py` | The right entries, newest first, for an organization, a contact and a deal | 6 |
| `test_move.py` | Top, middle, bottom, empty column, same column up and down. Positions stay 0, 1, 2 with no gaps. A move within a column writes no entry. A failure halfway changes nothing. | 7 |
| `test_dashboard.py` | Every figure against a small hand-worked example, including empty months, year end and an empty database | 8 |

Each API file also covers "not found" (`404`) and invalid input (`422`).

### Frontend unit tests (Vitest)

| File, next to its code in `frontend/src/` | What it proves | Phase |
| --- | --- | --- |
| `App.test.tsx` | The five sections show and link correctly | 1 |
| `format.test.ts` | `$48,000 USD`, `$48k`, dates and "2 hours ago" | 3 |
| `components/DataTable.test.tsx` | Search, sort up and down (numbers and dates as well as text), empty state | 3 |
| `components/ConfirmDelete.test.tsx` | Lists what goes with the record. Cancel deletes nothing. | 3 |
| Form tests, one per form | Required fields, limits and formats, message next to the field, typed text kept after a failed save | 3 to 6 |
| `rules.test.ts` | The same shared cases as the backend | 5 |
| `components/Timeline.test.tsx` | Newest first. System entries have no actions. | 6 |
| `components/pipeline/board.test.ts` | Order and totals after a move, the 90-day limit, and drops into a column with hidden deals | 7 |
| `components/dashboard/River.test.tsx` | Heights match the values, including zero | 8 |

### End-to-end tests (Playwright, installed Chrome)

Every test fails on a browser console error, or on any request to an outside server. The one test that causes a failed save on purpose allows only that error.

| File in `e2e/` | What it proves | Success criterion | Phase |
| --- | --- | --- | --- |
| `start.spec.ts` | The app opens on the dashboard, and every section shows sample data | 1 | 1, finished in 8 |
| `organizations.spec.ts` | Add, search, sort, edit, delete with the right warning, reload | 2, 3 | 3 |
| `contacts.spec.ts` | The same, plus the status filter and links to the organization and deals | 2, 3 | 4 |
| `deals.spec.ts` | The same, plus the stage filter, late badge and linked records | 2, 3 | 5 |
| `activities.spec.ts` | Log an activity with a follow-up, see it first in the timeline, edit it, delete it. Stage and status changes appear by themselves. | 5 | 6 |
| `pipeline.spec.ts` | Drag to another column and within one, by mouse and by keyboard. Totals change before the server answers. Order, stage and probability are right after a reload and in the Deals table. Add in a column. Late cards stand out. A failed save puts the card back. Reopening a won deal opens its edit form. "See all" opens the filtered list. | 4 | 7 |
| `dashboard.spec.ts` | Winning a deal changes the figures and charts. A new follow-up appears, and goes when marked done. Open totals match the board. | 5, 6 | 8 |
| `reset.spec.ts` | A change survives a restart, and `npm run seed` brings the sample data back | 2 | 9 |
| `screens.spec.ts` | Takes a screenshot of every screen at 1440, 1280 and 1024 px, for the check by eye | 7 | 9 |

### Checks by hand

Tests can't prove these, and the MVP isn't done without them.

- **Look and feel (criterion 7):** every screen compared with the brand and the final mockups.
- **Full walkthrough (criterion 8):** every section and action in a real browser, with the console open.
- **Offline:** the app used with the network off.
- **Owner's click-through (criterion 9):** you use it yourself and say it works and feels right.
