// PreToolUse hook: blocks edits to .env files. .env.example is not secret, so it is allowed.
// A shell command can edit a file in too many ways to tell apart, so any that names one is blocked.
import { readFileSync, realpathSync } from 'node:fs'
import { basename } from 'node:path'

const SECRET_NAME = /^\.env(\.(?!example$).+)?$/i
const NAMED_IN_COMMAND = /(?<![\w.-])\.env(?!\.example\b)(?![\w-])/i

// Follows links, so another name for .env is caught too.
function realName(path) {
  try {
    return basename(realpathSync(path))
  } catch {
    return basename(path) // A new file.
  }
}

const isSecretFile = (path) => [basename(path), realName(path)].some((n) => SECRET_NAME.test(n))

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'))
const path = input.file_path ?? input.notebook_path

const blocked = path ? isSecretFile(path) : NAMED_IN_COMMAND.test(input.command ?? '')

if (blocked) {
  console.error('Blocked: .env holds secrets, so only the owner edits it.')
  process.exit(2)
}
