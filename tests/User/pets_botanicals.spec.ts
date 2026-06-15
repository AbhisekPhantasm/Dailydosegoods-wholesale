import * as fs from 'fs';
import { test, expect, Page } from '@playwright/test';

async function takeSS(page: Page, name: string) {
  if (!fs.existsSync('screenshots/User/pets_botanicals')) {
    fs.mkdirSync('screenshots/User/pets_botanicals', { recursive: true });
  }
  const safeName = name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_');
  await page.screenshot({ path: `screenshots/User/pets_botanicals/${safeName}.png`, fullPage: true });
}

test('Pets Botanicals Page', async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("https://wholesale.dailydosegoods.com/")

  //Age Verification 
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
  await page.waitForTimeout(5000)

  // LOGIN
  await page.locator('.mt-2').first().click();
  await page.getByRole('textbox', { name: 'Username or Email' }).pressSequentially('abhisek@phantasm.co.in', { delay: 100 });
  await page.getByRole('textbox', { name: 'Your password' }).pressSequentially('123456789', { delay: 100 });
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.waitForTimeout(2000);

  //pet botanicals link
  await page.getByRole('link', { name: 'Pet\'s Botanicals' }).first().click();
  await page.waitForTimeout(2000);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1000);

  // Shop Now
  await page.locator('.btn.btn-xs.bg-dark').first().click();
  await page.waitForTimeout(2000);
  await page.locator('.product-img-action-wrap').nth(0).waitFor({ state: 'visible' })
  await takeSS(page, `first_deal`);
  await page.goBack();
  await page.waitForTimeout(2000);

  const categoryUrl = "https://wholesale.dailydosegoods.com/petsbotanicals-page";
  const totalDeals = 8;
  const cards = await page.locator('.card.text-center.mb-3').all();

  for (const card of cards) {
    await card.waitFor({ state: 'visible' });
  }

  for (let i = 1; i <= totalDeals; i++) {
    if (page.url() !== categoryUrl) {
      await page.goto(categoryUrl);
      await page.waitForLoadState('networkidle');
    }

    console.log(`Processing Deal ${i}...`);
    const currentDeal = page.getByRole('img', { name: `Deal ${i}` }).first();
    await currentDeal.evaluate((el) => { el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' }); });
    await page.waitForTimeout(1000);

    await takeSS(page, `deal_${i}_BEFORE`);
    await currentDeal.click({ force: true });
    await page.waitForLoadState('networkidle');
    await takeSS(page, `deal_${i}_AFTER`);
    await page.goto(categoryUrl);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
  }

  await page.locator(".btn.text-white.mt-1.d-flex.align-items-center.justify-content-start").click({ force: true });
  await page.waitForTimeout(2000);
  await page.locator('img').first().waitFor({ state: 'visible' });
  await takeSS(page, "Features->Shop now")
  await page.goBack();
  await page.waitForTimeout(2000);

  // Our Categories
  const categories = ['Tinctures', 'Capsules', 'Topicals'];

  for (const category of categories) {
    await page.getByRole('link', { name: new RegExp(`.*${category}`, 'i') }).click();
    await page.locator('img').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(2000)

    // const detailImage = page.locator('img.product-detail-image').first();
    // await detailImage.waitFor({ state: 'visible', timeout: 5000 });

    const screenshotName = category.toLowerCase().replace(/\s+/g, '_');
    await page.screenshot({ path: `screenshots/User/pets_botanicals/${screenshotName}.png` });

    await page.goBack();
  }

  //Disclaimer
  const disclaimerLocator = page.locator('.col-xl-8.col-lg-12.col-md-12.mb-15');
  const disclaimerText = await disclaimerLocator.innerText();
  console.log('--- FDA Disclaimer Text ---');
  console.log(disclaimerText);
  console.log('---------------------------');
}); 