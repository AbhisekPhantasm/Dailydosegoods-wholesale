import { test, Page, Locator } from '@playwright/test';
import * as fs from 'fs';

// Helper function to take safe-named screenshots
async function takeSS(page: Page, name: string) {
  if (!fs.existsSync('screenshots/User/blog')) {
    fs.mkdirSync('screenshots/User/blog', { recursive: true });
  }

  const safeName = name
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_');

  await page.screenshot({
    path: `screenshots/User/blog/${safeName}.png`,
    fullPage: true,
  });
}

// Handler for the Age Verification Modal
async function handleAge(page: Page) {
  const ageYes = page.locator('button:has-text("YES"), .age-verify-button:has-text("YES")');
  const modalContainer = page.locator('#age-verification-wrapper, .modal, .age-verify-popup');

  try {
    await ageYes.waitFor({ state: 'visible', timeout: 5000 });
    await ageYes.click();
    await modalContainer.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
    await page.waitForTimeout(2000);
  } catch (e) { }
}

// Ensure the accordion is expanded (only click if currently collapsed)
async function ensureAccordionExpanded(header: Locator) {
  const isExpanded = await header.getAttribute('aria-expanded');
  if (isExpanded !== 'true') {
    await header.scrollIntoViewIfNeeded();
    await header.click();
    await header.page().waitForTimeout(1000); // wait for expand animation
  }
}

// Ensure the accordion is collapsed (only click if currently expanded)
async function ensureAccordionCollapsed(header: Locator) {
  const isExpanded = await header.getAttribute('aria-expanded');
  if (isExpanded === 'true') {
    await header.scrollIntoViewIfNeeded();
    await header.click();
    await header.page().waitForTimeout(500); // wait for collapse animation
  }
}

// Deterministic navigation back to the blog page to prevent history/redirect bugs
async function navigateToBlogPage(page: Page) {
  console.log('Navigating back to blog category list page...');
  await page.goto('https://wholesale.dailydosegoods.com/blog-category-list');
  await page.waitForLoadState('load');
  // Wait for sidebar widgets, category accordions, and blog posts to be fully loaded
  await page.locator('div.sidebar-widget').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.locator('.MuiAccordion-root').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.locator('article').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(2000);
}

test('Blog Page Filters and Post Navigation', async ({ page }) => {
  // Set generous timeout since we are doing extensive navigation
  test.setTimeout(600000);

  console.log('Navigating to homepage to handle age verification...');
  await page.goto('https://wholesale.dailydosegoods.com/');
  await handleAge(page);
  await page.waitForTimeout(2000);

  // LOGIN
  await page.locator('.mt-2').first().click();
  await page.getByRole('textbox', { name: 'Username or Email' }).pressSequentially('abhisek@phantasm.co.in', { delay: 100 });
  await page.getByRole('textbox', { name: 'Your password' }).pressSequentially('123456789', { delay: 100 });
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.waitForTimeout(2000);

  // Initial navigation to blog page
  await navigateToBlogPage(page);

  // ----------------------------------------------------
  // STEP 1: Click each brand, take screenshot, navigate back
  // ----------------------------------------------------
  console.log('\n--- Starting Step 1: Brands Sidebar ---');
  const brandWidget = page.locator('div.sidebar-widget').filter({ has: page.locator('h5', { hasText: 'Brand' }) });
  const brandLinks = brandWidget.locator('ul > li a');
  const brandCount = await brandLinks.count();
  console.log(`Found ${brandCount} brands.`);

  for (let i = 0; i < brandCount; i++) {
    // Re-locate elements dynamically to avoid stale elements after page load
    const currentBrand = page.locator('div.sidebar-widget')
      .filter({ has: page.locator('h5', { hasText: 'Brand' }) })
      .locator('ul > li a')
      .nth(i);

    await currentBrand.scrollIntoViewIfNeeded();
    const brandName = (await currentBrand.innerText()).trim();
    console.log(`Brand [${i + 1}/${brandCount}]: Clicking "${brandName}"`);

    await currentBrand.click();
    await page.waitForLoadState('networkidle');
    await page.locator('img').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(3000); // Wait for product listing images to load

    await takeSS(page, `Brand_${brandName}`);

    // Explicitly return to the blog category list
    await navigateToBlogPage(page);
  }

  // // ----------------------------------------------------
  // // STEP 2: Click each category subcategory, take screenshot, navigate back
  // // ----------------------------------------------------
  // console.log('\n--- Starting Step 2: Categories Accordion ---');
  // const accordionCount = await page.locator('.MuiAccordion-root').count();
  // console.log(`Found ${accordionCount} category accordions.`);

  // for (let i = 0; i < accordionCount; i++) {
  //   let accordion = page.locator('.MuiAccordion-root').nth(i);
  //   let header = accordion.locator('.MuiAccordionSummary-root');
  //   const categoryName = (await header.innerText()).trim();

  //   // Scroll header into view and expand
  //   await ensureAccordionExpanded(header);

  //   const subLinks = accordion.locator('.MuiAccordionDetails-root a');
  //   const subCount = await subLinks.count();
  //   console.log(`Category [${categoryName}]: Found ${subCount} subcategories.`);

  //   if (subCount === 0) {
  //     // Accordion is empty, collapse it and move to next
  //     await ensureAccordionCollapsed(header);
  //     continue;
  //   }

  //   // Iterate through each subcategory in the accordion
  //   for (let j = 0; j < subCount; j++) {
  //     // Re-locate the accordion and header since page was reloaded
  //     accordion = page.locator('.MuiAccordion-root').nth(i);
  //     header = accordion.locator('.MuiAccordionSummary-root');

  //     // Expand accordion if needed
  //     await ensureAccordionExpanded(header);

  //     const link = accordion.locator('.MuiAccordionDetails-root a').nth(j);
  //     const subName = (await link.innerText()).trim() || `Sub_${j}`;
  //     console.log(`  Subcategory [${j + 1}/${subCount}]: Clicking "${categoryName} -> ${subName}"`);

  //     await link.scrollIntoViewIfNeeded();
  //     await link.click();

  //     await page.waitForLoadState('networkidle');
  //     await page.locator('img').first().waitFor({ state: 'visible' });
  //     await page.waitForTimeout(3000); // Wait for product listing images to load

  //     await takeSS(page, `Category_${categoryName}_${subName}`);

  //     // Explicitly return to the blog category list
  //     await navigateToBlogPage(page);
  //   }
  // }

  // ----------------------------------------------------
  // STEP 3: Click each blog post, verify name in console, take screenshot, navigate back
  // ----------------------------------------------------
  console.log('\n--- Starting Step 3: Blog Posts ---');
  const blogCount = await page.locator('article').count();
  console.log(`Found ${blogCount} blog posts.`);

  for (let i = 0; i < blogCount; i++) {
    // Re-locate article dynamically
    const article = page.locator('article').nth(i);
    const title = (await article.locator('h3').innerText()).trim();

    // Print the blog name in console for verification
    console.log(`Blog [${i + 1}/${blogCount}]: Verifying title: "${title}"`);

    // Click the "Read more" link
    const readMore = article.locator('.text-brand:has-text("Read more")');
    await readMore.scrollIntoViewIfNeeded();
    await readMore.click();

    // Wait for the blog detail page to load
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Wait for blog images/text to load


    await takeSS(page, `Blog_${title}`);

    // Explicitly return to the blog category list
    await navigateToBlogPage(page);
  }

  console.log('\nAll steps completed successfully!');
});