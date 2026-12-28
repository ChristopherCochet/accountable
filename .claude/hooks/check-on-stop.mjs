// Stop hook: runs the quick checks when the agent finishes a turn.
// The first failure goes back to the agent. The second only warns, so it can't loop.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const REPORT_LIMIT = 8000

// Each line starts with its check's name, so keep the failed checks' lines and drop the rest.
function failureReport(output) {
  const lines = output.split('\n')
  const failed = lines.flatMap(
    (line) => line.match(/^(\[[^\]]+\]) .* exited with code (?!0\b)/)?.[1] ?? [],
  )
  const theirs = lines.filter((line) => failed.some((name) => line.startsWith(name)))
  return (theirs.length ? theirs.join('\n') : output).slice(-REPORT_LIMIT)
}

const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, 'utf8'))

const check = spawnSync('npm run check:quick 2>&1', {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  encoding: 'utf8',
  maxBuffer: 50 * 1024 * 1024,
  shell: true,
})

if (check.status === 0) process.exit(0)

if (alreadyBlocked) {
  console.log(JSON.stringify({ systemMessage: 'npm run check:quick still fails.' }))
  process.exit(0)
}

console.error(
  `npm run check:quick failed. Fix it.\n${failureReport(check.stdout ?? String(check.error))}`,
)
process.exit(2)
