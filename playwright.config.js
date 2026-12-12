// Локальні перевірки: `npx playwright test` піднімає сайт з цієї папки й перевіряє його в WebKit (рушій Safari, як на iPhone) і Chromium.
const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:8767', trace: 'retain-on-failure' },
  webServer: { command: 'python3 -m http.server 8767', url: 'http://localhost:8767/index.html', reuseExistingServer: true },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15 Pro'] } },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
