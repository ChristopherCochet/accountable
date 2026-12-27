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

## Next

- Plan the build: data model, API, screens, order of work.
- Check `docs/TECH_STACK.md` fits the plan.
- Build the sample data and reset command.

## Open

- Exact sample data volumes (left to the planner).
- Sign-in, several users and a record of who did what are for a later intent.
