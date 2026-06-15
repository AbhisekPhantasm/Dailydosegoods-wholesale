import { test, expect } from '@playwright/test';

test('Legal Hize', async ({ page }) => {
    test.setTimeout(1200000); // 20 minutes
    await page.goto('https://wholesale.dailydosegoods.com/');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(4000);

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

    console.log("Navigating to Legal Hize category page...");
    await page.locator('a[href="/legalhize-page"]').first().click();
    console.log("Clicked Legal Hize header link.");
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // SHOP NOW BUTTONS
    const shopNowButton = page.getByRole('button', { name: 'SHOP NOW' }).or(page.getByRole('link', { name: 'SHOP NOW' }));
    const buttonCount = await shopNowButton.count();
    const buttonsToClick = Math.min(buttonCount, 7);
    for (let i = 0; i < buttonsToClick; i++) {
        const btn = shopNowButton.nth(i);
        await btn.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await btn.click();
        await page.waitForLoadState('domcontentloaded');
        await page.locator('img').first().waitFor({ state: 'visible' });
        await page.waitForTimeout(2000);
        await page.goBack();
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);
    }

    const sections = [5, 7, 8];
    for (const sectionId of sections) {
        const xpathSelector = `xpath=/html/body/div[1]/div/main/div[2]/section[${sectionId}]/div/div/div[2]/div/a/div/div[2]`;
        const count = await page.locator(xpathSelector).count();
        for (let i = 0; i < count; i++) {
            const element = page.locator(xpathSelector).nth(i);
            await element.scrollIntoViewIfNeeded();
            await page.waitForTimeout(800);
            await element.click();
            await page.waitForLoadState('domcontentloaded');
            await page.locator('img').first().waitFor({ state: 'visible' });
            await page.waitForTimeout(2000);
            await page.screenshot({ path: `screenshots/User/legalhize/section_${sectionId}_item_${i + 1}.png`, fullPage: true });
            await page.goBack();
            await page.waitForLoadState('domcontentloaded');
            await page.waitForTimeout(2000);
        }
    }

    await page.getByRole('button', { name: 'SHOP ALL PRODUCTS' }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.locator('img').first().waitFor({ state: 'visible' });
    await page.screenshot({ path: `screenshots/User/legalhize/Shop All Products.png`, fullPage: true });
    await page.goBack();

    const disclaimerLocator = page.locator('.col-xl-8.col-lg-12.col-md-12.mb-15');
    const disclaimerText = await disclaimerLocator.innerText();
    console.log('--- FDA Disclaimer Text ---');
    console.log(disclaimerText);
    console.log('---------------------------');
})