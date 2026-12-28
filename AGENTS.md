# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first: it describes the whole product as it stands today.

- `docs/spec.md`: what the product is and how it works
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: coding standards to follow when writing code
- `docs/STATUS.md`: what's done so far, and the decisions made
- `docs/changes/<branch name>/`: one folder per change, with its `intent.md` (what and why) and `plan.md` (how). Read only the current change's folder, the one named after the current branch.

Update `docs/STATUS.md` when you finish a piece of work, and every time a decision worth documenting is made (add it to the Decisions section with the date)

## Testing

`npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, which starts the app itself). All three groups run even if one fails, and the command fails if any test fails.

`npm run check` runs every check and fails if any of them fails: Prettier and ESLint, ruff, a complexity limit of 15, tsc, ty, gitleaks, and `npm test` with unit test coverage of at least 80%. It needs [gitleaks](https://github.com/gitleaks/gitleaks) installed.

- `npm run check:quick`: the same without the end-to-end tests, for while you work
- `npm run format`: fixes the formatting

## Hooks

- Git pre-commit (`lefthook.yml`, installed by `npm install`): formats the staged files, then runs lint, types and gitleaks. No tests.
- When Claude Code finishes a turn (`.claude/hooks/check-on-stop.mjs`): runs `npm run check:quick`. It blocks once, then only warns.
- Before Claude Code edits a file or runs a shell command (`.claude/hooks/block-env-edits.mjs`): blocks edits to `.env` files, and any shell command that names one.

## CI

`.github/workflows/ci.yml` runs on every push to any branch. It scans for secrets first, then runs `npm run check`. When a run fails in the browser tests, it keeps the Playwright report. It uses no secrets.

Run `npm run check` before calling a piece of work finished. Fix failures rather than skipping or weakening tests or rules. If a rule doesn't suit the project, ask the owner first.
