import { defineConfig } from '@playwright/test'
import path from 'node:path'

// Own ports and own database, so a test run never touches your data.
const API_PORT = 8100
const WEB_PORT = 5174
const database = path.resolve('backend/data/e2e.db')

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  forbidOnly: true,
  // CI also writes an HTML report, which the workflow uploads when a run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    // Containers give Chrome little shared memory, which makes tabs crash.
    launchOptions: { args: ['--disable-dev-shm-usage'] },
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npm run seed && uv run --directory backend uvicorn app.main:app --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: database },
    },
    {
      command: `npm run dev --workspace frontend -- --port ${WEB_PORT} --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      env: { BACKEND_PORT: String(API_PORT), VITE_CACHE_DIR: 'node_modules/.vite-e2e' },
    },
  ],
})
