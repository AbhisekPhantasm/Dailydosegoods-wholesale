import * as fs from 'fs';
import { test, expect, Page, Selectors } from '@playwright/test';

async function takeSS(page: Page, name: string) {
  if (!fs.existsSync('screenshots/User/think_botanicals')) {
    fs.mkdirSync('screenshots/User/think_botanicals', { recursive: true });
  }
  const safeName = name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_');
  await page.screenshot({ path: `screenshots/User/think_botanicals/${safeName}.png`, fullPage: true });
}

test('Think Botanicals Page', async ({ page }) => {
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
  await page.getByRole('link', { name: 'Think Botanicals' }).first().click()
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);
  await takeSS(page, 'think_botanicals');

  const clickStep = async (selector: string, ssName: string) => {
    await page.locator(selector).first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await takeSS(page, ssName);
    await page.goBack();
    await page.waitForLoadState('networkidle');
  };

  await clickStep('.btn.btn-xs.bg-dark', 'think_botanicals_after_click');
  await clickStep('span:has-text("Discover Our Thinks")', 'after_discover_our_thinks');

  //Featured Products
  const featuredProducts = [
    'Migraine Roll On – 375mg',
    'Lemon Sleep Gummies 750mg – 30ct Jar',
    'Think Botanicals Isolate Gelcaps 25MG – CBD – 30ct',
    'Mixed Berry Calm Gummies 750mg – 30ct Jar',
    'THINK BOTANICALS BLUE LOTUS – 5CT',
    'THINK BOTANICALS WHITE LOTUS – 5CT',
    'Mixed Berry Calm Gummies 250mg – 10ct Bag'
  ];

  for (const productName of featuredProducts) {
    console.log(`Processing Product: ${productName}`);
    const productHeading = page.getByRole('heading', { name: productName, level: 6 }).first();
    if ((await productHeading.count()) === 0) {
      console.log(`Product not found: ${productName}`);
      continue;
    }
    await productHeading.scrollIntoViewIfNeeded();

    await page.waitForTimeout(500);

    await productHeading.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await takeSS(page, `product_${productName.replace(/\s+/g, '_')}`);

    console.log(`Returning from ${productName}...`);
    const returnLink = page.getByRole('link', { name: 'Think Botanicals' }).first();
    if (await returnLink.isVisible()) {
      await returnLink.click();
    } else {
      await page.goBack();
    }
    await page.waitForLoadState('domcontentloaded');
    await page.getByRole('heading', { name: featuredProducts[0], level: 6 })
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1000);
  }

  // 1. Define the locator
  const shopButtons = page.locator(".btn.text-white.mt-1.d-flex.align-items-center.justify-content-start");
  const buttonCount = await shopButtons.count();
  console.log(`Found ${buttonCount} specific Shop Now buttons.`);

  for (let i = 0; i < buttonCount; i++) {
    console.log(`Processing Shop Button #${i + 1}`);
    const currentBtn = shopButtons.nth(i);
    await currentBtn.scrollIntoViewIfNeeded();
    await currentBtn.click({ force: true });
    await page.waitForLoadState('networkidle');
    await takeSS(page, `shop_btn_${i + 1}`);
    console.log(`Returning from Shop Button #${i + 1}`);
    await page.goBack();
    await page.waitForLoadState('domcontentloaded');
    await shopButtons.first().waitFor({ state: 'visible' });
    await page.waitForTimeout(1000);
  }

  const categories = ['Topicals', 'Gelcaps', 'Gummies'];

  for (const cat of categories) {
    console.log(`Processing Category: ${cat}`);

    const heading = page.locator('h2.card-title').filter({ hasText: cat });
    await heading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await heading.click();
    await page.waitForLoadState('networkidle');
    await takeSS(page, `${cat.toLowerCase()}_page_load`);
    console.log(`Returning from ${cat}...`);
    await page.goBack();
    await page.waitForLoadState('networkidle');
    await page.locator('h2.card-title').filter({ hasText: categories[0] }).waitFor({ state: 'visible' });
    await page.waitForTimeout(1000);
  }

  const disclaimerLocator = page.locator('.col-xl-8.col-lg-12.col-md-12.mb-15');
  const disclaimerText = await disclaimerLocator.innerText();
  console.log('--- FDA Disclaimer Text ---');
  console.log(disclaimerText);
  console.log('---------------------------');

  await page.goto('/');

});