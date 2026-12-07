import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:43127', trace: 'retain-on-failure' },
  webServer: {
    command: 'bun run start --hostname 127.0.0.1 --port 43127',
    url: 'http://127.0.0.1:43127',
    reuseExistingServer: false,
  },
});
