# Status

**Phase:** Planning (branch `mvp`). No application code yet.

## Done

- Intent interviewed and clarified in `docs/intent.md`:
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
- Build plan written in `docs/plan.md`: files that change, nine phases, risks and proof (the tests).

## Decisions

The main choices so far, newest first. Details are in `docs/spec.md`.

- **2026-12-27, design patterns:** added dependency injection, central error handling, custom hooks, a query key factory and a shared data table. Forms share only the outer panel, not a config-driven form.
- **2026-12-27, pipeline cards:** clicking a card opens the deal and dragging moves it. By keyboard, Space picks up and drops, Enter opens.
- **2026-12-27, code layout:** code is grouped by business area (`features/`), with the same layers inside each.
- **2026-12-27, database changes:** Alembic migrations from phase 2, so later changes keep the data.
- **2026-12-27, data types:** the frontend's types are generated from the backend's API, from phase 3.
- **2026-12-27, run instructions:** they go in this file, as the tech stack says (not a separate `docs/RUNNING.md`). Written in phase 1, checked in phase 9.
- **2026-12-27, dashboard figures:** the dashboard's figures are those in the chosen mockup (open pipeline, expected revenue, revenue and deals won this month), plus an overdue count on the follow-ups panel. No year-to-date totals, open deal count or tiles.
- **2026-12-27, build plan:** nine phases, as laid out in `docs/plan.md`.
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

- Start the build with phase 1 of `docs/plan.md` (project skeleton).

## Open

- Sign-in, several users and a record of who did what are for a later intent.
