import { defineConfig } from '@playwright/test'
const published = process.env.TEST_PAGES === '1'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  fullyParallel: true,
  timeout: published ? 60000 : 30000,
  expect: { timeout: published ? 15000 : 5000 },
  use: {
    baseURL: published ? 'https://starzzangna.github.io/canvas-studio/' : 'http://127.0.0.1:4342/',
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    locale: 'ko-KR',
    trace: 'retain-on-failure',
  },
  webServer: published
    ? undefined
    : {
        command:
          'node node_modules/vite/bin/vite.js preview --bypass-lock --host 127.0.0.1 --port 4342 --strictPort',
        url: 'http://127.0.0.1:4342',
        reuseExistingServer: false,
      },
})
