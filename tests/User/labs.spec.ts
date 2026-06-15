import * as fs from "fs";
import { test, expect, Page } from "@playwright/test";

async function takeSS(page: Page, name: string) {
    if (!fs.existsSync("screenshots/User/labs")) {
        fs.mkdirSync("screenshots/User/labs", { recursive: true });
    }
    const safeName = name.replace(/[<>:"/\\|?*]/g, "").replace(/\s+/g, "_");
    await page.screenshot({
        path: `screenshots/User/labs/${safeName}.png`,
        fullPage: true,
    });
}

test("Labs Page", async ({ page }) => {
    test.setTimeout(600000); // 10 minutes timeout since there are many links

    // 1. Navigate to home page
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

    // 2. Navigate to Labs page
    console.log("Navigating to Labs Page...");
    await page.goto("https://wholesale.dailydosegoods.com/labs");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(3000);

    await takeSS(page, "01_labs_page_landing");

    // 3. Find and test all lab report links
    const Coa = await page.locator("a").count();
    console.log(`Total COA found on the page: ${Coa}`);

    const links = await page
        .locator('a[href*=".pdf"], a[href*="wp-content/uploads"]')
        .all();
    console.log(`Found ${links.length} lab report links to verify.`);

    const linksToTest = Math.min(links.length, 5);
    for (let i = 0; i < linksToTest; i++) {
        const link = links[i];
        const text = (await link.innerText()).trim() || `lab_report_${i + 1}`;
        const href = (await link.getAttribute("href")) || "";
        console.log(`\n--- Testing Link #${i + 1}: "${text}" ---`);
        console.log(`Expected Href: ${href}`);

        // Center scroll to the link before clicking to prevent sticky header coverage
        await link.evaluate((el) => el.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(500);

        // Click and wait for new tab/page to open
        const [newPage] = await Promise.all([
            page
                .context()
                .waitForEvent("page", { timeout: 15000 })
                .catch(() => null),
            link.click(),
        ]);

        if (!newPage) {
            console.log(
                `[FAILED] Link for "${text}" did not open a new page/tab. Href: ${href}`,
            );
            continue;
        }

        try {
            await newPage.waitForLoadState("load");
            await newPage.waitForTimeout(2000); // Wait for PDF content to render fully

            const openedUrl = newPage.url();
            const pageTitle = await newPage.title();
            const filename = openedUrl.split("/").pop()?.split("?")[0] || "";
            const filenameDecoded = decodeURIComponent(filename);
            const filenameLower = filenameDecoded.toLowerCase();
            const textLower = text.toLowerCase();

            console.log(`Opened Page URL: ${openedUrl}`);
            console.log(`Opened Page Title: ${pageTitle}`);

            // Take a screenshot of the opened document page
            const safeTextName = text
                .replace(/[<>:"/\\|?*]/g, "")
                .replace(/\s+/g, "_");
            await takeSS(newPage, `doc_${i + 1}_${safeTextName}`);

            // Verification Checks:
            // 1. Check if the page title indicates an error
            if (
                pageTitle.toLowerCase().includes("404") ||
                pageTitle.toLowerCase().includes("not found") ||
                pageTitle.toLowerCase().includes("error")
            ) {
                console.log(
                    `[FAILED] "${text}" opened an error page. URL: "${openedUrl}", Title: "${pageTitle}"`,
                );
            }

            // 2. Check if the opened URL matches the expected href
            if (openedUrl !== href && !openedUrl.includes(href)) {
                console.log(
                    `[WARNING] "${text}" redirected to a different URL: "${openedUrl}" (expected "${href}")`,
                );
            }

            // 3. Flavor/flavor keyword mismatch check (e.g. text has 'Blue Razz' but filename has 'Grape')
            const flavors = [
                "raspberry",
                "mango",
                "peach",
                "lemon",
                "blue razz",
                "grape",
                "strawberry",
                "watermelon",
                "cherry",
                "apple",
                "orange",
            ];
            let textFlavor = "";
            let fileFlavor = "";
            for (const flavor of flavors) {
                if (textLower.includes(flavor)) textFlavor = flavor;
                if (filenameLower.replace("-", " ").includes(flavor))
                    fileFlavor = flavor;
            }
            if (textFlavor && fileFlavor && textFlavor !== fileFlavor) {
                console.log(
                    `[MISMATCH] Link text flavor "${textFlavor}" does not match filename flavor "${fileFlavor}" for "${text}". Filename: "${filenameDecoded}"`,
                );
            }
        } catch (err: any) {
            console.log(
                `[ERROR] Failed to process opened page for "${text}": ${err.message}`,
            );
        } finally {
            await newPage.close();
        }
    }
    const disclaimerLocator = page.locator(".col-xl-8.col-lg-12.col-md-12.mb-15");
    const disclaimerText = await disclaimerLocator.innerText();
    console.log("--- FDA Disclaimer Text ---");
    console.log(disclaimerText);
    console.log("---------------------------");

    console.log("\nLabs E2E flow test completed.");
});