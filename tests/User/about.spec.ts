import * as fs from 'fs';
import { test, expect, Page } from '@playwright/test';

async function takeSS(page: Page, name: string) {
  if (!fs.existsSync('screenshots/User/about')) {
    fs.mkdirSync('screenshots/User/about', { recursive: true });
  }
  const safeName = name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_');
  await page.screenshot({ path: `screenshots/User/about/${safeName}.png`, fullPage: true });
}

test('About Page', async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("https://wholesale.dailydosegoods.com/")

  const handleAge = async () => {
    const ageYes = page.locator('button:has-text("YES"), .age-verify-button:has-text("YES")');
    const modalContainer = page.locator('#age-verification-wrapper, .modal, .age-verify-popup');

    try {
      await ageYes.waitFor({ state: 'visible', timeout: 5000 });
      await ageYes.click();
      await modalContainer.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
    } catch (e) { }
  };

  await handleAge();

  // LOGIN
  await page.locator('.mt-2').first().click();
  await page.getByRole('textbox', { name: 'Username or Email' }).pressSequentially('abhisek@phantasm.co.in', { delay: 100 });
  await page.getByRole('textbox', { name: 'Your password' }).pressSequentially('123456789', { delay: 100 });
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.waitForTimeout(2000);
  await page.getByRole('link', { name: 'About' }).first().click();
  await page.waitForTimeout(2000);
  await takeSS(page, 'About Page')
  const followUs = page.getByRole('heading', { name: 'Follow Us' });
  await followUs.scrollIntoViewIfNeeded();

  while (!(await followUs.isVisible())) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(500);
    await takeSS(page, 'scrolling');
    await page.waitForTimeout(500);
  }
  const disclaimerLocator = page.locator('.col-xl-8.col-lg-12.col-md-12.mb-15');
  const disclaimerText = await disclaimerLocator.innerText();
  console.log('--- FDA Disclaimer Text ---');
  console.log(disclaimerText);
  console.log('---------------------------');
});
