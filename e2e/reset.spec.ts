import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { rmSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from './fixtures'

// Its own server and database, so it can be stopped and started again.
const PORT = 8101
const API = `http://127.0.0.1:${PORT}/api`
const database = path.resolve('backend/data/e2e-reset.db')
const env = { ...process.env, ACCOUNTABLE_DB: database }
const python = path.resolve(
  '.venv',
  process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
)

let server: ChildProcess | undefined

async function start() {
  server = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--port', String(PORT)], {
    cwd: 'backend',
    env,
    stdio: 'ignore',
  })
  await expect
    .poll(() => fetch(`${API}/health`).then((r) => r.ok, () => false), { timeout: 20_000 })
    .toBe(true)
}

async function stop() {
  if (!server || server.exitCode !== null) return
  const stopped = new Promise((resolve) => server!.once('exit', resolve))
  server.kill()
  await stopped
}

const names = async () => {
  const list: { name: string }[] = await (await fetch(`${API}/organizations`)).json()
  return list.map((organization) => organization.name)
}

test.beforeAll(() => rmSync(database, { force: true }))
test.afterAll(stop)

test('a change survives a restart, and seed brings the sample data back', async () => {
  await start()
  expect(await names()).toContain('Harborline Freight') // a new database fills itself
  const created = await fetch(`${API}/organizations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Kept After Restart' }),
  })
  expect(created.status).toBe(201)

  await stop()
  await start()
  expect(await names()).toContain('Kept After Restart')

  // `npm run seed` runs this, while the app is still running.
  const seed = spawnSync(python, ['-m', 'app.seed'], { cwd: 'backend', env })
  expect(seed.status).toBe(0)
  expect(await names()).not.toContain('Kept After Restart')
  expect(await names()).toHaveLength(10)
})
