import * as fs from 'fs';
import { test, expect, Page } from '@playwright/test';

async function takeSS(page: Page, name: string) {
  if (!fs.existsSync('screenshots/User/contact')) {
    fs.mkdirSync('screenshots/User/contact', { recursive: true });
  }
  const safeName = name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_');
  await page.screenshot({ path: `screenshots/User/contact/${safeName}.png`, fullPage: true });
}

test('Contact Page', async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("https://wholesale.dailydosegoods.com/")

  // Age Verification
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
  await page.getByRole('link', { name: 'Contact' }).first().click()
  await page.waitForTimeout(2000)

  // Fill form with different data
  const timestamp = Date.now();
  await page.getByRole('textbox', { name: 'First Name' }).scrollIntoViewIfNeeded();
  await page.getByRole('textbox', { name: 'First Name' }).fill(`User_${timestamp}`);
  await page.locator('#contact-form').getByPlaceholder('Email').scrollIntoViewIfNeeded();
  await page.locator('#contact-form').getByPlaceholder('Email').fill(`test_${timestamp}@example.com`);
  await page.getByRole('textbox', { name: 'Phone Number' }).scrollIntoViewIfNeeded();
  await page.getByRole('textbox', { name: 'Phone Number' }).fill('1234567890');
  await page.getByRole('textbox', { name: 'Subject' }).scrollIntoViewIfNeeded();
  await page.getByRole('textbox', { name: 'Subject' }).fill(`Subject ${timestamp}`);
  await page.locator('[name="message"]').fill(`Message content ${timestamp}`);

  await takeSS(page, 'form_filled');
  // await page.getByRole('button', { name: 'Send message' }).click();
  await takeSS(page, 'form_submitted');
  await page.getByRole('button', { name: 'Shipping & Returns' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Shipping & Returns' }).click();
  await page.waitForTimeout(1000);
  await page.goBack();
  await page.waitForTimeout(1000);
  await takeSS(page, 'shipping_and_returns');
  await page.getByRole('button', { name: 'Lab Work' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Lab Work' }).click();
  await page.waitForTimeout(1000)
  await takeSS(page, 'lab_work');
  await page.goBack();
  await page.waitForTimeout(1000);

  await page.getByPlaceholder('Your email address').fill(`test_${timestamp}@example.com`);
  await takeSS(page, 'email_reentered');

  const disclaimerLocator = page.locator('.col-xl-8.col-lg-12.col-md-12.mb-15');
  const disclaimerText = await disclaimerLocator.innerText();
  console.log('--- FDA Disclaimer Text ---');
  console.log(disclaimerText);
  console.log('---------------------------');
});
