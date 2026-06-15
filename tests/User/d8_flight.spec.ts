import * as fs from "fs";
import { test, expect, Page } from "@playwright/test";

async function takeSS(page: Page, name: string) {
  if (!fs.existsSync("screenshots/User/d8_flight")) {
    fs.mkdirSync("screenshots/User/d8_flight", { recursive: true });
  }
  const safeName = name.replace(/[<>:"/\\|?*]/g, "").replace(/\s+/g, "_");
  await page.screenshot({
    path: `screenshots/User/d8_flight/${safeName}.png`,
    fullPage: true,
  });
}

test("D8 Flight Page", async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("https://wholesale.dailydosegoods.com/");
  await page.waitForLoadState("load");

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
  await page.getByRole("link", { name: "D8 Flight" }).first().click();
  await takeSS(page, `d8_flight`);
  await page.waitForTimeout(2000);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1000);

  await page.locator(".btn.btn-xs.bg-dark").click();
  await page.waitForTimeout(2000);
  await takeSS(page, `d8_flight`);
  // await page.waitForTimeout(2000);
  await page.goBack();
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  //SHOP NOW BUTTONS
  const shopNowButtons = page.locator('button:has-text("SHOP NOW")');
  const totalButtons = await shopNowButtons.count();
  console.log(`Found ${totalButtons} Shop Now buttons.`);

  for (let i = 0; i < totalButtons; i++) {
    const btn = shopNowButtons.nth(i);
    console.log(`Opening Shop Now button #${i + 1} of ${totalButtons}`);
    await btn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    await takeSS(page, `shop_now_${i + 1}_BEFORE`);

    await btn.click({ force: true });
    await page.waitForLoadState("load");
    await page.waitForTimeout(3000);

    await takeSS(page, `shop_now_${i + 1}_AFTER`);
    await page.goBack();
    await page.waitForLoadState("domcontentloaded");
    await page.waitForTimeout(2000);
  }

  //Read More
  const buttons = page.locator(
    "button.btn.btn-dark.d-flex.align-items-center.mt-2",
  );
  const total = await buttons.count();
  console.log(`Total "Read More" buttons found: ${total}`);
  console.log(`Processing the first ${Math.min(total, 6)} buttons...`);

  for (let i = 0; i < Math.min(total, 6); i++) {
    const button = page
      .locator("button.btn.btn-dark.d-flex.align-items-center.mt-2")
      .nth(i);
    console.log(`Opening "Read More" button #${i + 1}`);
    await button.scrollIntoViewIfNeeded();
    await takeSS(page, `read_more_${i + 1}_BEFORE`);

    await Promise.all([
      page.waitForLoadState("domcontentloaded"),
      button.click(),
    ]);
    await takeSS(page, `read_more_${i + 1}_AFTER`);
    await page.goBack();
    await page.waitForTimeout(2000);
    if (
      page.url() === "https://wholesale.dailydosegoods.com/" ||
      page.url().endsWith(".com/")
    ) {
      console.log("Redirected to Home page. Returning to D8 Flight...");
      await page.goto("https://wholesale.dailydosegoods.com/d8Flight-page");
      await page.waitForLoadState("load");
    }
    await page
      .locator("button.btn.btn-dark.d-flex.align-items-center.mt-2")
      .first()
      .waitFor({ state: "visible" });
    await page.goto("https://wholesale.dailydosegoods.com/d8Flight-page");
  }

  //Featured Products
  const productNames = [
    "Tropical Frenzy Disposable -",
    "THCA Grape Syrup 1000mg",
    "Green Crack 200mg Doobies 5ct",
    "Exotics Lemon Haze Lime Delta 8 300mg Single Gummy 25ct Jar",
  ];

  for (const name of productNames) {
    console.log(`Opening product: ${name}`);
    const productHeading = page.getByRole("heading", { name });
    await productHeading.waitFor({ state: "visible" });
    await productHeading.click();
    await page.waitForLoadState("networkidle");
    await page.locator('img').first().waitFor({ state: "visible" });
    await page.waitForTimeout(2000);
    await takeSS(page, `d8_flight_product_${name.replace(/\s+/g, "_")}`);
    await page.goto("https://wholesale.dailydosegoods.com/d8Flight-page");

    await page
      .getByRole("heading", { name: productNames[0] })
      .waitFor({ state: "visible" });
  }

  //Deals
  const deals = [
    "Deal 1 Gummies",
    "Deal 2 Disposables",
    "Deal 3 Syrups",
    "Deal 4 Tintures",
    "Deal 5 Sauce",
    // "Deal 6 Doobbies",
  ];

  for (const dealName of deals) {
    console.log(`Processing: ${dealName}`);
    await page.getByRole("link", { name: dealName }).click();
    await page.waitForLoadState("load");
    await page.waitForTimeout(2000);
    await page.locator("img").first().waitFor({ state: "visible" });
    await takeSS(page, `d8_flight_${dealName}`);
    await page.goBack();
    await page.waitForTimeout(2000);
  }

  //Email Subscription
  const timestamp = Date.now();
  await page
    .getByRole("textbox", { name: "Your email address" })
    .scrollIntoViewIfNeeded();
  await page
    .getByRole("textbox", { name: "Your email address" })
    .fill(`test_${timestamp}@example.com`);
  await takeSS(page, `d8_flight_email`);
  await page.goto("/");

  const disclaimerLocator = page.locator(".col-xl-8.col-lg-12.col-md-12.mb-15");
  const disclaimerText = await disclaimerLocator.innerText();
  console.log("--- FDA Disclaimer Text ---");
  console.log(disclaimerText);
  console.log("---------------------------");
});