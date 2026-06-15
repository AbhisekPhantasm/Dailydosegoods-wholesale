import * as fs from "fs";
import { test, expect, Page } from "@playwright/test";

async function takeSS(page: Page, name: string) {
    if (!fs.existsSync("screenshots/User/shop")) {
        fs.mkdirSync("screenshots/User/shop", { recursive: true });
    }
    const safeName = name.replace(/[<>:"/\\|?*]/g, "").replace(/\s+/g, "_");
    await page.screenshot({
        path: `screenshots/User/shop/${safeName}.png`,
        fullPage: true,
    });
}

// Lazy-loaded images (served from a separate CDN: wp.dailydosegoods.com)
async function autoScroll(page: Page, step = 600, pause = 250) {
    await page.evaluate(
        async ({ step, pause }) => {
            const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
            let last = -1;
            for (let y = 0; ; y += step) {
                window.scrollTo(0, y);
                await sleep(pause);
                const height = document.body.scrollHeight;
                if (y >= height) {
                    if (height === last) break;
                    last = height;
                }
            }
            window.scrollTo(0, 0);
        },
        { step, pause },
    );
}

// Wait until product images are actually rendered (decoded)
async function waitForProductImages(page: Page, timeout = 30000) {
    const imgSelector = ".product-img-action-wrap img";
    if (
        await page
            .getByRole("heading", { name: "No Products Found", level: 3 })
            .isVisible()
    ) {
        console.log("No Products Found");
        return;
    }

    // Some grids only (re)render product images once the sort order changes.
    const sortSelect = page.locator(
        "div.sort-by-product-wrap > div.sort-by-dropdown-wrap > select",
    );
    if (await sortSelect.count()) {
        try {
            const values = await sortSelect
                .locator("option")
                .evaluateAll((opts) =>
                    (opts as HTMLOptionElement[]).map((o) => o.value),
                );
            const current = await sortSelect.inputValue();
            const next = values.find((v) => v && v !== current);
            if (next !== undefined) {
                await sortSelect.selectOption(next);
                await page.waitForTimeout(1500);
            }
        } catch (e) {
            console.log("Could not change sort-by dropdown.");
        }
    }

    // Make sure at least one product image is in the DOM first.
    await page
        .locator(imgSelector)
        .first()
        .waitFor({ state: "visible", timeout })
        .catch(() => console.log("No product images appeared in time."));

    // Trigger lazy-loading for every card before checking load state.
    await autoScroll(page);

    await page
        .waitForFunction(
            (selector) => {
                const imgs = Array.from(
                    document.querySelectorAll<HTMLImageElement>(selector),
                );
                if (imgs.length === 0) return false;
                return imgs.every((img) => img.complete && img.naturalWidth > 0);
            },
            imgSelector,
            { timeout },
        )
        .catch(() => console.log("Some product images did not finish loading."));
}

test("Shop Page", async ({ page }) => {
    test.setTimeout(6000000);
    await page.goto("https://wholesale.dailydosegoods.com/");

    const handleAge = async () => {
        console.log("Checking for age verification modal...");
        const ageYes = page.locator(
            'button:has-text("YES"), .age-verify-button:has-text("YES")',
        );
        try {
            await ageYes.waitFor({ state: "visible", timeout: 10000 });
            console.log("Age verification modal found, clicking YES...");
            await ageYes.click();
            await ageYes
                .waitFor({ state: "hidden", timeout: 10000 })
                .catch(() => console.log("Age modal did not disappear"));
        } catch (e) {
            console.log("Age verification modal not found or already dismissed.");
        }
    };

    await handleAge();
    await page.waitForTimeout(2000);

    //  --- Login Section ---
    console.log("Starting Task: Login Nest");
    await page.locator(`//div[3]/a/img`).first().click();
    await page.waitForTimeout(2000);
    await page
        .getByRole("textbox", { name: "Username or Email" })
        .fill("abhisek@phantasm.co.in");
    await page.getByRole("textbox", { name: "Your password" }).fill("123456789");
    await page.getByRole("button", { name: "Log in" }).click();
    await page.getByRole("button", { name: "OK" }).click();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);
    await takeSS(page, "login_nest");
    console.log("Finished Task: Login Nest (Screenshot saved)");
    await page.goto("https://wholesale.dailydosegoods.com/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(5000);

    await page
        .getByRole("link", { name: "Shop" })
        .first()
        .waitFor({ state: "visible", timeout: 10000 });
    await page.getByRole("link", { name: "Shop" }).first().click();

    await page.waitForLoadState("load");
    await page.waitForTimeout(6000);

    //CATEGORY FILTERS
    const categoryCount = 6;

    for (let i = 1; i <= categoryCount; i++) {
        const labelLocator = page.locator(`//div[${i}]/div/label`);
        await page.waitForLoadState("load");
        const labelCount = await labelLocator.count();

        for (let j = 0; j < labelCount; j++) {
            const currentLabel = labelLocator.nth(j);
            const labelName = (await currentLabel.innerText())
                .replace(/[^a-z0-9]/gi, "_")
                .toLowerCase();

            await currentLabel.scrollIntoViewIfNeeded();
            await page.waitForTimeout(1000);
            await currentLabel.click({ force: true });

            await waitForProductImages(page);

            await page.screenshot({
                path: `screenshots/User/shop/category_${labelName}_${i}_${j}.png`,
                fullPage: true,
            });

            const product = await page.locator(".product-img-action-wrap").nth(0);

            if (await product.isVisible()) {
                await page.waitForTimeout(1000);
                await product.click();

                await page.waitForLoadState("domcontentloaded");
                await page.waitForTimeout(1500);

                await page.screenshot({
                    path: `screenshots/User/shop/product_${labelName}_${i}_${j}.png`,
                    fullPage: true,
                });

                const addToCartBtn = page.getByRole("button", { name: "ADD TO CART" });
                const outOfStock = page.getByRole("button", { name: "Out of Stock" });

                if ((await outOfStock.isVisible()) || !(await addToCartBtn.isVisible())) {
                    console.log("Product is out of stock, going back...");
                    await page.goBack();
                    await page.waitForLoadState("networkidle");
                    await page.waitForTimeout(2000);
                } else {
                    await page.locator(".fi-rs-angle-small-up").click();
                    await page.waitForTimeout(800);

                    await addToCartBtn.click();
                    await page.waitForTimeout(2000);

                    await page.getByRole("button", { name: "Close cart" }).click();
                    await page.waitForTimeout(1000);

                    await page.goBack();
                    await page.waitForLoadState("networkidle");
                    await page.waitForTimeout(2000);
                }
            }

            const clearAll = page.getByText("Clear All");
            if (await clearAll.isVisible()) {
                await clearAll.click();
                await page.waitForLoadState("networkidle");
                await page.waitForTimeout(1500);
            }
        }
    }

    //Page Navigation
    const totalPages = 5;
    for (let i = 0; i < totalPages; i++) {
        console.log(`Processing Page ${i + 1}`);
        const product = page.locator(".product-img-action-wrap").nth(0);
        await product.waitFor({ state: "visible", timeout: 20000 });
        await page.waitForTimeout(1000);
        await product.click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(5000);
        await page.goBack();
        await page.waitForLoadState("domcontentloaded");
        await waitForProductImages(page);
        const nextBtn = page.getByRole("button", { name: "Go to next page" });
        try {
            await nextBtn.scrollIntoViewIfNeeded();
            await nextBtn.waitFor({ state: "visible", timeout: 5000 });
            console.log(`Clicking next page button...`);
            await nextBtn.click();
            await waitForProductImages(page);
        } catch (error: any) {
            console.log(
                `Could not click next button on page ${i + 1}. Error: ${error.message}`,
            );
            break;
        }
    }

    const disclaimerLocator = page.locator(".col-xl-8.col-lg-12.col-md-12.mb-15");
    const disclaimerText = await disclaimerLocator.innerText();
    console.log("--- FDA Disclaimer Text ---");
    console.log(disclaimerText);
    console.log("---------------------------");

    console.log("\nBrands sidebar.");
    const baselink = page.locator(`div.sidebar-widget > ul > li`);

    const baselinkCount = await baselink.count();
    console.log(`Found ${baselinkCount} links.`);
    for (let i = 0; i < baselinkCount; i++) {
        if (i == 0) {
            page.locator(`div.sidebar-widget > ul > li`).nth(15).click();
        }
        const currentLink = baselink.nth(i);
        const linkName = (await currentLink.innerText())
            .replace(/[^a-z0-9]/gi, "_")
            .toLowerCase();

        await currentLink.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
        console.log(`Clicking link #${i + 1}...`);
        // For links past index 8, the whole row is the clickable button with the
        // brand text left-aligned, so click near the right edge (vertically
        // centered) to hit a non-text area. Earlier links use a normal click.
        const box = i > 8 ? await currentLink.boundingBox() : null;
        if (box) {
            await currentLink.click({
                position: { x: box.width - 15, y: box.height / 2 },
                force: true,
            });
            // switch (i) {
            //   case 8: // D8 Flight
            //     for (let j = 0; j < 8; j++) {
            //       const subLink = page
            //         .locator(`li > div.align-items-center > input`)
            //         .nth(j);
            //       const subName = (await subLink.innerText()).trim();
            //       console.log(`Clicking D8 Flight subcategory #${j + 1}: ${subName}`);
            //       await subLink.scrollIntoViewIfNeeded();
            //       await page.waitForTimeout(2000);
            //       await subLink.click();
            //       await waitForProductImages(page);
            //       await page.waitForTimeout(2000);
            //       await subLink.click();
            //       await page.waitForTimeout(2000);
            //       await page.waitForLoadState("domcontentloaded");
            //       await takeSS(
            //         page,
            //         `brand_${i + 1}_sub_${j + 1}_${subName.replace(/\s+/g, "_")}`,
            //       );
            //       // await page.goBack();
            //       await page.waitForLoadState("domcontentloaded");
            //     }
            //     break;

            //   case 9: // Think Botanicals
            //     for (let j = 9; j < 15; j++) {
            //       const subLink = page
            //         .locator(`li > div.align-items-center > input`)
            //         .nth(j);
            //       const subName = (await subLink.innerText()).trim();
            //       console.log(
            //         `Clicking Think Botanicals subcategory #${j + 1}: ${subName}`,
            //       );
            //       await subLink.scrollIntoViewIfNeeded();
            //       await page.waitForTimeout(2000);
            //       await subLink.click();
            //       await page.waitForTimeout(2000);
            //       await page.waitForLoadState("domcontentloaded");
            //       await takeSS(
            //         page,
            //         `brand_${i + 1}_sub_${j + 1}_${subName.replace(/\s+/g, "_")}`,
            //       );
            //       // await page.goBack();
            //       await page.waitForLoadState("domcontentloaded");
            //     }
            //     break;

            //   case 10: // Pet Botanicals
            //     for (let j = 15; j < 18; j++) {
            //       const subLink = page
            //         .locator(`li > div.align-items-center > input`)
            //         .nth(j);
            //       const subName = (await subLink.innerText()).trim();
            //       console.log(
            //         `Clicking Pet Botanicals subcategory #${j + 1}: ${subName}`,
            //       );
            //       await subLink.scrollIntoViewIfNeeded();
            //       await page.waitForTimeout(2000);
            //       await subLink.click();
            //       await page.waitForTimeout(2000);
            //       await page.waitForLoadState("domcontentloaded");
            //       await takeSS(
            //         page,
            //         `brand_${i + 1}_sub_${j + 1}_${subName.replace(/\s+/g, "_")}`,
            //       );
            //       // await page.goBack();
            //       await page.waitForLoadState("domcontentloaded");
            //     }
            //     break;

            //   // Add more cases for Hittzy, Zio, Sweet Mary, Legalhize, etc.
            //   default:
            //     console.log(`No subcategory loop defined for brand index ${i}`);
            //     break;
            // }
            if (i == baselinkCount - 1) {
                for (let j = 0; j < 21; j++) {
                    const subLink = page
                        .locator(`li > div.align-items-center > input`)
                        .nth(j);
                    const subName = (await subLink.innerText()).trim();
                    console.log(
                        `Clicking Pet Botanicals subcategory #${j + 1}: ${subName}`,
                    );
                    await subLink.scrollIntoViewIfNeeded();
                    await page.waitForTimeout(2000);
                    // if (j == 20) {
                    //   await page.waitForLoadState("domcontentloaded");
                    //   await baselink.nth(15).click();
                    //   await page.waitForLoadState("load");
                    // }
                    await subLink.click();
                    await waitForProductImages(page);
                    await page.waitForTimeout(2000);

                    await subLink.click();
                    await page.waitForLoadState("domcontentloaded");
                    await takeSS(
                        page,
                        `brand_${i + 1}_sub_${j + 1}_${subName.replace(/\s+/g, "_")}`,
                    );
                    // await page.goBack();
                    await page.waitForLoadState("domcontentloaded");
                }
            }
        } else {
            await currentLink.click();

            await page.waitForLoadState("networkidle");
            await waitForProductImages(page);
            await page.screenshot({
                path: `screenshots/User/shop/brand_${linkName}_${i}.png`,
                fullPage: true,
            });
            await page.goBack();
            await page.waitForLoadState("networkidle");
            await page.waitForTimeout(2000);
        }
    }
});