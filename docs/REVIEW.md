# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong: empty data, bad input, a failed save.
- **Data safety:** nothing is lost, duplicated or left inconsistent. Look closely at deletes, moves between pipeline stages, database migrations and the seed command.
- **Security:** no secrets are committed, personal data doesn't leave the app, input is checked by the backend and not only the browser, and the app makes no outside requests. The MVP has no sign-in by design, so don't report that on its own.
- **Matches spec.md:** the change does what `docs/spec.md` says, with nothing missing. Anything added beyond it was asked for by the owner and is written into the spec in the same change. Use the current change's `docs/changes/<branch name>/plan.md` only when the change builds one of its phases.
- **Undescribed code:** flag any code that `docs/spec.md` doesn't describe.
- **Coding standards:** the change follows `docs/STANDARDS.md`.
- **Tests:** new or changed behavior has a test that would fail without the change, and no test was skipped or weakened to get a pass.

## Important

An Important finding must be fixed before the change merges. A finding is Important if it:

- breaks behavior that should work
- loses or corrupts data, or shows totals that disagree between screens
- leaks secrets or personal data
- breaks a rule in `AGENTS.md`, including `npm test` or `npm run check` failing

## Nits

A nit is a small point, such as naming or a simpler way to write something, that doesn't block the merge. Report at most five per review. Leave formatting and lint to `npm run check`.

## Report

- List Important findings first, then nits.
- For each finding, give the file and line, what goes wrong and how to make it happen.
- Check a finding against the code before reporting it. If you couldn't confirm it, say so.
- If there is nothing Important, say so plainly.
