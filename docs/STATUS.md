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

## Decisions

The main choices so far, newest first. Details are in `docs/spec.md`.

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

- Start the build, step 1 of the build order in the spec (project skeleton).

## Open

- Sign-in, several users and a record of who did what are for a later intent.
