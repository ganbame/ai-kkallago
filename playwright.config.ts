import { defineConfig } from '@playwright/test';
const launchOptions = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
// 4401: 키가 없는 서버(저장해 둔 값), 4402: 가짜 GenRank 서버에서 새 주를 받는 서버
export default defineConfig({
  testDir: 'tests/e2e', workers: 1, timeout: 40000, use: { launchOptions, baseURL: 'http://localhost:4401' },
  webServer: [{ command: 'node tests/fake-genrank.mjs', port: 4391 }, { command: 'npx next start -p 4401', port: 4401, env: { GENRANK_API_KEY: '' } }, { command: 'npx next build && npx next start -p 4402', port: 4402, timeout: 120000, env: { NEXT_DIST: '.next-new', GENRANK_API_KEY: 'test', GENRANK_API_BASE: 'http://127.0.0.1:4391' } }],
});
