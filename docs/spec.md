# Spec: Accountable

What Accountable is and how it works today: the problem it solves, its behaviour and its design. It is built on `docs/TECH_STACK.md` and the brand skill in `.claude/skills/brand/`. A change that alters what the product does updates this file in the same change.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies it deals with, who its contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM, meant to grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer. It covers the everyday CRM essentials, and should feel sharp, modern and professional.

It is a demo and learning build. Its job is to show a sales CRM working end to end, so the sample data is the point, not a placeholder to be cleared before real use. Running a real business on it is not a goal yet.

- **Five sections:** Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline.
- **Four kinds of record:** organizations (companies we do business with), contacts (people, including leads and customers), deals (potential sales) and activities (something that happened, or needs to happen, with a contact or deal). A lead is a contact with the lead status, so there's no separate list of leads.
- **One user, one computer:** there is no sign-in, and no other systems are involved.
- **Runs locally** with one command, on Mac, Linux or Windows, and needs no internet connection to use.
- **Every change is kept**, across a browser refresh and a restart. One command resets the data to the sample data.

## Overview

A single-page React app talks to a FastAPI backend over a JSON API. The backend keeps everything in one SQLite file.

```text
Browser (React + Vite, port 5173)
   │  fetch /api/...   (Vite proxies to the backend in dev)
   ▼
FastAPI (port 8000)
   routers  ->  services  ->  repositories  ->  SQLAlchemy Core  ->  SQLite file
   (HTTP)       (rules)       (queries)
```

Layers, so each part has one job:

- **Routers:** read the request, call a service, return JSON. No rules here.
- **Services:** business rules. Stage probabilities, move-a-deal, stage-change logging, delete impact, follow-ups.
- **Repositories:** all database access, one per table, using SQLAlchemy Core expressions (no raw SQL).
- **Schemas (Pydantic):** validate what comes in and shape what goes out.

Patterns used where they fit:

- **Repository:** keeps queries out of the rules and makes services easy to unit test.
- **Service layer / Unit of work:** a move or a delete changes several rows (the deal, its column order, a timeline entry). One service call runs in one database transaction, so it all happens or none of it does.
- **Single source of truth for rules:** stage list, default probabilities and "open" and "late" live in one backend module and one frontend module, not scattered.
- **Optimistic update (frontend):** the board changes the moment you drop a card, then confirms with the server and rolls back with a message if it fails.
- **Dependency injection (FastAPI `Depends`):** each request is handed its database connection and "today", so tests can pass in their own.
- **Central error handling:** services raise plain errors such as "not found" or "name taken", and one place in `main.py` turns them into `404`, `409` or `422`.
- **Custom hooks:** each area has its own data hooks, such as `useDeals` and `useMoveDeal`, so screens don't fetch or save directly.
- **Query key factory:** one file names all the cached data, and each change uses it to say what to reload, so screens don't show different figures.
- **Shared components:** one `DataTable`, given each area's columns. Forms share only the outer panel (Save, Cancel, error display) and each area writes its own fields.

## Repo layout

```text
package.json            root scripts, frontend/ as a workspace
pyproject.toml, uv.lock repo root (per the stack)
backend/
  app/
    main.py             FastAPI app, router wiring
    config.py           database path and "today"
    db.py               engine and tables (SQLAlchemy Core)
    rules.py            stages, probabilities, open/late, expected revenue
    deletes.py          what a delete would remove, across areas
    dependencies.py     what each request is handed: connection, today, now
    errors.py           service errors and their responses
    repository.py       queries every table needs
    schemas.py          field types shared by the areas
    openapi.py          prints the API description
    seed.py             sample data, relative to today; `npm run seed` calls it
    features/           one folder per area: organizations, contacts, deals,
                        activities, dashboard. Each holds its router.py,
                        service.py, repository.py and schemas.py
  migrations/           Alembic database changes, in order
  tests/                pytest
frontend/
  src/
    features/           one folder per area: organizations, contacts, deals,
                        activities, pipeline, dashboard. Pages, forms, data hooks
    components/         shared parts: DataTable, FormPanel, ConfirmDelete
    api/                typed fetch client, query keys, types generated from the backend
    rules.ts            stages, probabilities, open/late, formatMoney
    theme/              brand tokens (CSS variables), fonts
  (Vitest tests next to the code)
e2e/                    Playwright Test, own database, starts the app itself
scripts/                types.mjs generates the frontend's types; gitleaks settings
shared/rule-cases.json  example deals that both copies of the rules are tested against
```

Code is grouped by business area, so a new area such as products or invoices is a new folder. Inside an area the layers stay the same. A folder only has the files it needs. Code used by several areas sits outside `features/`.

Library choices (popular and well supported, per the stack):

| Need | Library |
| --- | --- |
| Routing | React Router |
| Server data, caching, optimistic updates | TanStack Query |
| Data tables (sort, search) | TanStack Table |
| Drag and drop | dnd-kit (sortable, multiple containers) |
| Charts | Recharts (line, bar). The river is a small SVG component of our own, since chart libraries don't offer that shape. |
| Forms and validation | React Hook Form + Zod |
| Styling | Tailwind CSS, with the brand tokens as its theme |
| Backend validation | Pydantic (comes with FastAPI) |
| Database changes | Alembic |
| Frontend data types | openapi-typescript, from the backend's API description |
| Run two processes | concurrently |

## Data model

Dates are plain dates; "happened at" is a timestamp. Times are stored as local time without a zone. IDs are integers. All tables have `created_at` and `updated_at`. SQLite runs with `PRAGMA foreign_keys = ON`.

**organization**
`id`, `name` (required, unique), `website`, `industry`, `notes`

**contact**
`id`, `name` (required), `email`, `phone`, `job_title`, `organization_id` (required, FK, delete cascades), `status` (`lead` | `qualified` | `customer`)

**deal**
`id`, `name` (required), `organization_id` (required, FK, delete cascades), `contact_id` (optional, FK, set null on delete), `stage` (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value` (whole US dollars, integer, 0 or more), `probability` (0–100), `close_date`, `position` (order within its stage column)

**activity**
`id`, `kind` (`note` | `call` | `email` | `stage_change` | `status_change`), `contact_id` and `deal_id` (exactly one is set; both FKs cascade on delete), `description`, `occurred_at`, `follow_up_date` (optional), `follow_up_done` (boolean, default false)

Constraints in the database: one-of check on `activity.contact_id` / `deal_id`, enum checks on `kind`, `status` and `stage`, probability between 0 and 100. Indexes on the foreign keys, `deal(stage, position)` and `activity(follow_up_date)`.

### Rules (in `rules.py` and `rules.ts`)

- Open deal: stage is not `won` or `lost`.
- Expected revenue of a deal: `value × probability / 100`.
- Late deal: open and `close_date` is before today (the server's local date).
- Stage defaults: new 10, qualified 25, proposal 50, negotiation 75, won 100, lost 0.
- Moving a deal to a different stage sets its probability to the new stage's default and writes a `stage_change` activity: "Moved from Proposal to Negotiation". Moving to won or lost also sets `close_date` to today.
- Moving a deal from won or lost back to an open stage keeps its `close_date`. When this is done by dragging, the edit form then opens at the close date, because the old date would make the deal late the next day. Closing the form without saving is fine: the move stays.
- Moving a deal within its stage only changes its order. It writes no entry.
- Total expected revenue is rounded once, to whole dollars, halves up.
- A probability typed by hand is kept until the stage changes. It is not allowed on won or lost deals.
- A deal whose stage changes without dragging (edit form), or that is newly added, goes to the top of its column.
- A deal's main contact must belong to the deal's organization; anything else is refused with `422`. Moving a contact to another organization clears it as main contact on its old deals.
- Changing a contact's status writes a `status_change` activity: "Status changed from Lead to Qualified".
- Ordering: `position` is a whole number within each stage, counted from 0. A move renumbers the source and target columns in one transaction, so it always stays tidy. Dropping at the top or bottom, or in between, all work the same way.

### Changing the database later

The tables are created and changed by Alembic migrations. The backend applies any new ones when it starts, so an existing database gains new tables and columns and keeps its data.

### Deleting

| Deleting | Also removes | Keeps |
| --- | --- | --- |
| Organization | Its contacts, its deals and all their activities | |
| Contact | Its activities | Deals where it was the main contact, now without one |
| Deal | Its activities | |

## API

The frontend's data types are generated from the backend's API description (`npm run types`), and `npm run check` fails if they are out of date.

All under `/api`, JSON in and out. Errors use normal HTTP codes with a short message (`404` not found, `422` invalid, `409` conflict such as a duplicate organization name).

| Method and path | What it does |
| --- | --- |
| `GET /health` | Says the backend is up |
| `GET /organizations`, `POST /organizations` | List (with contact and deal counts), create. Names are unique. |
| `GET/PATCH/DELETE /organizations/{id}` | One organization (with its contacts, deals), edit, delete |
| `GET /organizations/{id}/timeline` | Combined activity of its contacts and deals, newest first |
| `GET /contacts`, `POST /contacts` | List (`?status=` optional), create |
| `GET/PATCH/DELETE /contacts/{id}` | One contact (with the deals where it is the main contact), edit (a status change logs an entry), delete |
| `GET /contacts/{id}/timeline` | Its own activities and status changes, plus activities and stage moves on deals where it is the main contact, newest first |
| `GET /deals`, `POST /deals` | List, create (an optional stage places it at the top of that column) |
| `GET/PATCH/DELETE /deals/{id}` | One deal, edit (a stage change logs an entry), delete |
| `POST /deals/{id}/move` | Body `{stage, position}`. Used by drag and drop. Returns the updated deals of the affected columns. |
| `GET /deals/{id}/timeline` | Its timeline, newest first |
| `GET /{organizations,contacts,deals}/{id}/delete-impact` | Counts of what else would be deleted. Feeds the confirm dialog. |
| `POST /activities` | Log a note, call or email on a contact or deal |
| `PATCH/DELETE /activities/{id}` | Edit, mark follow-up done or not done, delete. Refused for system entries. |
| `GET /dashboard` | All dashboard figures in one response |

`GET /dashboard` returns:

- **KPIs:** open pipeline value, expected revenue, deals won this month, revenue won this month, overdue follow-ups count.
- **Won by month:** the last 12 months, each with deals won and revenue won. Months with none show zero.
- **Funnel:** per open stage plus won, the cumulative value and deal count (see decision 3).
- **Follow-ups:** not-done follow-ups, overdue first, then soonest, each with the contact or deal it belongs to.
- **Recent activity:** the latest 10 entries across everything, including system entries.
- **Top deals:** the 5 biggest won deals of all time.
- **Top organizations:** the 5 with the highest total won value of all time, each with its number of won deals.

## Screens

The chosen design is mocked up in `docs/mockups/`: `final-dashboard.html` and `final-pipeline.html`, with screenshots beside them. They set the layout and style. The other mockups there are the options it was picked from. The app differs from the mockups in that it has more won deals in the sample data, Won and Lost limited to the last 90 days, the darker Raspberry badges, and the overdue count on the follow-ups panel, among the behaviour described below. Where they differ, this spec wins.

Layout: a slim, white, fixed left sidebar (logo mark, then five sections, each an icon with its label underneath) and a content area on the `#F0F4F5` page background with white rounded panels and no outlines. Designed for laptop and desktop widths (1280 px and up, usable at 1024).

**Dashboard** (`/`)

- Key figures sit beside what they describe, with no separate row of tiles: open pipeline and expected revenue at the top of the page, revenue won and deals won this month above their charts.
- Pipeline visual, the main feature, across the full width: a "river" that flows left to right from New to Won in the stage colors. Its height at each stage is the cumulative value, with the stage name, value and deal count underneath.
- Below it, side by side: a line chart of revenue won per month and a bar chart of deals won per month, last 12 months.
- Then biggest deals won and top 5 organizations, side by side. Each name links to its page.
- Then follow-ups and recent activity, side by side.
- The middle of each river stage shows its conversion: the share of the previous stage's value that reached it. New is the 100% starting point.
- Hovering a river stage or a month on either chart shows a box with its details. A river stage also shows this on keyboard focus.
- The follow-ups and recent activity lists have a fixed height and scroll inside their panels.
- Follow-ups panel: the heading shows how many are overdue. Overdue ones are marked with Raspberry, and each has a "Done" button that updates the list and the count straight away.
- Recent activity panel: 10 latest entries with type icon, text, who it's about and relative time.

**Organizations, Contacts, Deals** (`/organizations`, `/contacts`, `/deals`)

- A table with a search box, sortable column headings (click to sort, click again to reverse), an "Add" button, and edit and delete on each row. Add and edit open in a side panel.
- Search also matches money and dates as shown. The Stage column sorts in pipeline order.
- The status and stage filters are kept in the page address, so they can be linked to.
- Contacts also have a status filter (All, Lead, Qualified, Customer) and a status badge.
- Deals also have a stage filter (All, then each stage), which the board's "See all" links use.
- Organizations show industry, website and contact and deal counts. Contacts show organization, job title, email, phone and status.
- Deals show organization, stage, value, probability and close date. Late deals have the close date in Raspberry with a "Late" badge.
- Clicking a row opens the detail page.
- Delete opens a confirm dialog that says what goes with it, using the delete-impact counts: "This also deletes 4 contacts, 6 deals and 23 activities."

**Detail pages** (`/organizations/:id`, `/contacts/:id`, `/deals/:id`)

- Header with the record's fields and Edit and Delete.
- Linked records as small tables or lists, each linking onward: organization shows contacts and deals; contact shows its organization and deals; deal shows its organization and main contact.
- Timeline, newest first. Contacts and deals have a "Log activity" form (type, description, when, optional follow-up date). Each user-made entry can be edited and deleted (deleting asks first), and one with a follow-up date has a checkbox to mark it done or not done. System entries look different (muted, no actions). Organizations show the combined timeline, read only.

**Deal form**

- Choosing a stage fills in its usual probability. On Won and Lost the probability is read only, and editing a deal into either also fills in today as the close date.
- Changing the organization clears the main contact, and only that organization's contacts are offered.

**Pipeline** (`/pipeline`)

- One column per stage: New, Qualified, Proposal, Negotiation, Won, Lost. The column header is a solid block in the stage color and shows the stage name, deal count, total value and expected revenue. A "+" in each header adds a deal at that stage, and an "Add deal" button at the top adds one at New.
- A board summary at the top: total open value and total expected revenue, left out of Won and Lost.
- A card shows deal name, organization, value, probability and close date. Open deals also have a small bar for their probability, in the stage color. Late cards have a pale Raspberry background and say "Late, was due Dec 15". Drag by the whole card. Clicking a card without dragging it opens the deal. Keyboard dragging works through dnd-kit: Space picks up and drops a card, and Enter opens the deal.
- Dropping anywhere in a column, including higher or lower in its own column, keeps it there. The totals change on drop, before the server answers. On failure the card snaps back and a message appears.
- Columns shrink to a minimum width, then the board scrolls sideways. Won and Lost stay visible, with shorter cards and no probability bar.
- Won and Lost show only deals with a close date in the last 90 days or later, so they don't grow forever. Their count and totals cover the same deals, and the header says "Last 90 days". A "See all" link at the bottom opens the Deals table filtered to that stage (`/deals?stage=won`). Older deals are hidden from the board only: the dashboard and the Deals table still include them. A drop is saved as a position in the full column, so hidden deals keep their order.

Money: tables and cards show `$48,000 USD`. Chart axes use `$48k`, with "USD" in the axis title.

Shared behaviours: empty states with a short line and an Add button; loading placeholders; form errors next to the field; the same toast for save failures. Plain business English, short labels, no exclamation marks.

## Look and feel (from the brand skill)

The brand guidelines take priority over any general design guidance.

- **Fonts:** Instrument Sans for headings and body. JetBrains Mono for money, counts and dates in tables and key figures. Instrument Serif is kept for a short accent line; no screen uses it yet.
- **Ink:** Midnight `#073B4C` on light surfaces. Page `#F0F4F5`, panels white, rounded, no outline, soft shadow at most.
- **Stage colors:** the brand gives three colors for things side by side, then Cerulean and Raspberry. Six stages need more than that. So: New = Cerulean `#118AB2`, Qualified = Marigold `#FFC145`, Proposal = Coral `#F78C6B`, Negotiation = Sea Green `#06D6A0`, Won = a deeper Sea Green, Lost = Sea Mist grey `#CDD8DB`. Raspberry is kept for "late" and "overdue", so it always means attention.
- **Late and Overdue badges and text** use a darker Raspberry, `#C01F48`, with white text on badges. It has a contrast ratio of about 6:1, where the brand Raspberry has 3.6:1.
- **Primary actions** use Sea Green with Midnight text. Delete uses the darker Raspberry `#C01F48` with white text, for the same contrast reason.
- **Small text:** Sea Green and Marigold are darkened for text on white (the check is a contrast ratio of at least 4.5:1). The bright versions are for fills, bars and chart marks only.
- Avoid single-edge borders on panels and top-of-page lines. Avoid gradient fills.
- Charts use the brand series order: Sea Green, Marigold, Coral, then Cerulean and Raspberry.
- Light mode only. The dark surface values are not used.

## Sample data

Created on first start when the database is new, and by `npm run seed` (which wipes and refills). Everything dated is relative to today.

- 10 organizations across at least 6 industries.
- 24 contacts: about 8 leads, 8 qualified, 8 customers, spread over the organizations (every organization has at least 1).
- 42 deals: all six stages used. About 20 Won over the last 12 months (most months with one to three, one or two with none, so the charts have shape without dropping to zero all the time), 4 Lost, and 18 open across New to Negotiation with close dates over the next 3 months. At least 3 open deals are late. Values range from $2,000 to $150,000.
- About 60 activities: notes, calls and emails over the last 3 months, a stage-change entry for some deals, at least 6 follow-ups due in the next 2 weeks and at least 3 overdue, a few already done.
- Names and companies are made up. No real people or real company names.

## Run and reset

Once, after getting the code: `npm install`, which needs the internet (so does the first `npm run dev`, which fetches Python 3.12 and the backend libraries). After that, `npm run dev` is the only command needed and the app works offline.

`docs/STATUS.md` tells a new user, in plain words, what to install first, and how to start, stop and reset the app (per the stack).

Per the stack: `npm run dev` (backend and frontend together), `npm test`, `npm run seed`. The database is a single file at `backend/data/accountable.db`, which is git-ignored. The backend brings the database up to date when it starts, and adds the sample data when the database is new. The test run uses its own database file and different ports, so it never touches your data and can run while `npm run dev` is up.

## Testing

- **Backend (pytest):** rules (probabilities, late, expected revenue); move service (ordering inside and across columns, probability reset, stage log entry, close date on Won and Lost); cascades and `contact_id` set null; delete impact counts; status-change logging; dashboard figures against a small fixed fixture; seed shape checks; API tests with FastAPI's test client for each endpoint including errors.
- **Frontend (Vitest):** rules and money formatting; table search and sort; board totals after a move, the 90-day limit on Won and Lost, and a drop into a column with hidden older deals; timeline ordering; forms validation.
- **End to end (Playwright, installed Chrome):** the app starting, each section, and the reset. Add, edit, search, sort and delete in each table, with the data still there after a reload. Drag a card to another column and within a column, reload, and check order, stage, probability and totals. Log an activity and a follow-up and see them in the timeline and on the dashboard. Mark a deal Won and see the dashboard change. Every test also fails on any browser console error.
- Passing tests isn't enough on its own: see "Before a change is done".

## Quality and validation

Testing says how we check. This section says what the app accepts, and what must be true before a piece of work counts as done.

### What the app accepts

Checked twice: in the form (Zod), so the user sees the problem next to the field straight away, and in the backend (Pydantic and services), which has the final say. The database constraints are the last safety net. Spaces at the start and end of text are trimmed, and a required field can't be only spaces.

| Record | Field | Rule |
| --- | --- | --- |
| Organization | Name | Required, up to 120 characters, unique ignoring upper and lower case (`409` if taken) |
| | Website | Optional, a valid web address. `https://` is added if missing. Only `http` and `https` are allowed, the host needs a dot, and no user name or spaces. |
| | Industry, notes | Optional |
| Contact | Name | Required, up to 120 characters |
| | Organization | Required, must exist |
| | Email | Optional, a valid email format |
| | Phone, job title | Optional |
| | Status | Lead, Qualified or Customer. Starts as Lead. |
| Deal | Name | Required, up to 120 characters |
| | Organization | Required, must exist |
| | Main contact | Optional, must belong to the deal's organization |
| | Stage | One of the six stages. Starts as New. |
| | Value | Required, whole US dollars, 0 to 1,000,000,000,000 |
| | Probability | Whole number, 0 to 100. Fixed at 100 for Won and 0 for Lost. |
| | Close date | Required, a valid date. Past dates are allowed, since a deal can be late. |
| Activity | Type | Note, Call or Email. System types can't be sent by a user. |
| | Belongs to | Exactly one contact or one deal |
| | Description | Required, up to 2,000 characters |
| | When | Required, starts as now |
| | Follow-up date | Optional, a valid date. "Done" needs a follow-up date. |

Error messages say what to fix in plain words, such as "Enter a name", and the form keeps what was typed.

### Quality bar

- **Data is safe:** a change is saved in full or not at all. A failed save never looks like it worked.
- **Figures agree:** the board, the tables and the dashboard show the same totals for the same data.
- **Feels quick:** with the sample data, a dropped card and its totals update at once, and pages show their content within about a second.
- **Accessible:** everything works by keyboard, focus is visible, fields have labels, small text meets 4.5:1 contrast, and color is never the only signal (late deals also say "Late").
- **Works offline:** no requests to outside servers when the app is used.
- **Clean code:** `npm run check` passes. Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules) for the frontend, Ruff for Python, a cyclomatic complexity of 15 at most per function, `tsc` and `ty` for types, gitleaks for secrets, and all tests with at least 80% unit test coverage. `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes formatting. A git pre-commit hook runs the formatting, lint, type and secret checks. Claude Code's hooks run `npm run check:quick` after each turn and block edits to `.env`. CI on GitHub runs the secret scan and then `npm run check` on every push.

### Before a change is done

1. `npm run check` passes.
2. New rules and validations have tests, for both accepted and refused input.
3. The new and changed screens have been used in a real browser, with no console errors, and compared with the brand.
4. This spec describes the change, and `docs/STATUS.md` is updated.
5. The owner has clicked through it and is happy with it.

## Design decisions

Choices behind the behaviour above, with the reason for each.

1. **Fonts work offline.** They are npm packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`) that ship with the app. No CDN links.
2. **System entries are activities.** Stage moves and contact status changes are stored as activities of kind `stage_change` and `status_change`. The app creates them, they can't be edited, deleted by hand or given a follow-up, and they go when their deal or contact is deleted.
3. **The funnel uses the current stage,** because there is no stage history. A deal counts toward its own stage and every earlier one, so the funnel only goes down. Lost deals are left out because we don't know where they dropped. Won deals count at every stage.
4. **The close date is "expected or actual".** Moving a deal to Won or Lost sets it to today, which puts it in the right month on the dashboard charts. The user can edit it afterwards.
5. **Stage probabilities** are New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. They are constants. Won and Lost can't be edited by hand.
6. **A contact always has an organization,** so deleting an organization deletes its contacts.
7. **A main contact belongs to the deal's organization,** otherwise the data contradicts itself.
8. **A contact's timeline** holds its own activities and status changes, plus activities and stage moves on deals where it is the main contact.
9. **Pipeline totals are worked out twice:** in the browser so the board updates at once, and in the backend for the dashboard. Both follow the same rules (open = not Won or Lost; expected = value × probability), and a test checks that they agree.
10. **A stage changed without dragging** puts the deal at the top of the column.
11. **Money always shows its currency:** `$48,000 USD`, or `$48k` on chart axes titled "USD".
12. **Sample dates are relative to today,** so the data differs a little on each reset. Tests use their own fixtures and database, and a separate test checks the sample data.
13. **Python is pinned** to `>=3.12,<3.13`, and `uv` fetches it.
14. **Commands work on every system:** `concurrently` for `npm run dev`, no shell-specific syntax in npm scripts, and `uv run` for everything Python.
15. **Six pipeline columns are tight on a laptop,** so they shrink to a minimum width and the board then scrolls sideways.
16. **Search and sort run in the browser** on whole lists. That is fine for hundreds of rows; real volumes would need them on the server.

## Not in the product

Sign-in, user accounts or several users, and a record of who did what; access from other computers; dark mode; a phone layout; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.
