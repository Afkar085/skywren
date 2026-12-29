import { defineConfig } from '@playwright/test';
// Set SKYWREN_URL to test a server that is already running. Otherwise the production build is served.
// SKYWREN_PORT changes the port of that build server.
const url = process.env.SKYWREN_URL, port = process.env.SKYWREN_PORT || '4173', local = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: './tests', testIgnore: 'unit/**', workers: 1, reporter: 'list', timeout: 90_000,
  use: {
    baseURL: url || local, viewport: { width: 960, height: 540 }, headless: true, channel: 'chromium',
    launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
  },
  webServer: url ? undefined : { command: `npm run preview -- --port ${port} --strictPort`, url: local, reuseExistingServer: false }
});
