const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:8017' },
  projects: [
    { name: 'Chromium desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'WebKit iPhone viewport', use: { ...devices['iPhone 13'] } }
  ],
  webServer: { command: 'node scripts/test-server.js', url: 'http://127.0.0.1:8017/my-fitness/' }
});
