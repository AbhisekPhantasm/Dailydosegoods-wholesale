import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html'], ['allure-playwright', { outputFolder: 'allure-results' }]],

  use: {
    baseURL: 'https://dailydosegoods.com',
    trace: 'on-first-retry',
    screenshot: 'on',
    headless: false,

    viewport: null,

    video: {
      mode: 'on',
      size: { width: 1920, height: 1080 }
    },

    launchOptions: {
      args: ['--start-maximized'],
    },
  },

  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
      },
    },
  ],
});