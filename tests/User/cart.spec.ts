import * as fs from "fs";
import { test, expect, Page } from "@playwright/test";

async function takeSS(page: Page, name: string) {
    console.log(`[takeSS] Taking screenshot: ${name}`);
    if (!fs.existsSync("screenshots/User/about")) {
        console.log("[takeSS] Screenshot directory does not exist, creating it");
        fs.mkdirSync("screenshots/User/about", { recursive: true });
    }
    const safeName = name.replace(/[<>:"/\\|?*]/g, "").replace(/\s+/g, "_");
    console.log(
        `[takeSS] Saving screenshot as: screenshots/User/about/${safeName}.png`,
    );
    await page.screenshot({
        path: `screenshots/User/about/${safeName}.png`,
        fullPage: true,
    });
    console.log(`[takeSS] Screenshot saved: ${safeName}`);
}

test("Cart page", async ({ page }) => {
    console.log("[Test] Starting 'Cart page' test");
    test.setTimeout(300000);
    console.log("[Test] Navigating to homepage");
    await page.goto("https://wholesale.dailydosegoods.com/");
    console.log("[Test] Homepage loaded");

    const handleAge = async () => {
        console.log("[handleAge] Checking for age verification modal");
        const ageYes = page.locator(
            'button:has-text("YES"), .age-verify-button:has-text("YES")',
        );
        const modalContainer = page.locator(
            "#age-verification-wrapper, .modal, .age-verify-popup",
        );

        try {
            console.log("[handleAge] Waiting for YES button to be visible");
            await ageYes.waitFor({ state: "visible", timeout: 5000 });
            console.log("[handleAge] YES button visible, clicking it");
            await ageYes.click();
            console.log("[handleAge] Waiting for modal to be hidden");
            await modalContainer
                .first()
                .waitFor({ state: "hidden", timeout: 5000 })
                .catch(() => { });
            console.log("[handleAge] Age verification handled");
        } catch (e) {
            console.log("[handleAge] No age verification modal found, continuing");
        }
    };

    await handleAge();

    // LOGIN
    console.log("[Login] Opening login form");
    await page.locator(".mt-2").first().click();
    console.log("[Login] Typing username/email");
    await page
        .getByRole("textbox", { name: "Username or Email" })
        .pressSequentially("abhisek@phantasm.co.in", { delay: 100 });
    console.log("[Login] Typing password");
    await page
        .getByRole("textbox", { name: "Your password" })
        .pressSequentially("123456789", { delay: 100 });
    console.log("[Login] Clicking 'Log in' button");
    await page.getByRole("button", { name: "Log in" }).click();
    console.log("[Login] Clicking 'OK' button");
    await page.getByRole("button", { name: "OK" }).click();
    console.log("[Login] Waiting 2s after login");
    await page.waitForTimeout(2000);

    console.log("[Cart] Opening cart via label");
    await page.locator(".lable").first().click();
    console.log("[Cart] Waiting 3s for cart to load");
    await page.waitForTimeout(3000);
    console.log("[Cart] Taking cart screenshot");
    await takeSS(page, "cart");

    console.log("[Cart] Checking if cart is empty");
    const isCartEmpty = await page.locator("text=Total quantity: 0").isVisible();
    console.log(`[Cart] Cart empty: ${isCartEmpty}`);

    if (isCartEmpty) {
        console.log("[Shop] Cart is empty, navigating to shop page");
        await page.goto("https://wholesale.dailydosegoods.com/shop");

        for (let i = 0; i < 1; i++) {
            console.log(`[Shop] Processing product index ${i}`);
            console.log("[Shop] Waiting for product wrappers to appear");
            await page.waitForSelector(".product-img-action-wrap");
            const currentProducts = page.locator(".product-img-action-wrap");
            console.log("[Shop] Waiting for first product to be visible");
            await currentProducts.first().waitFor({ state: "visible" });

            console.log(`[Shop] Scrolling product ${i} into view`);
            await currentProducts.nth(i).scrollIntoViewIfNeeded();
            console.log(`[Shop] Clicking product ${i}`);
            await currentProducts.nth(i).click();
            console.log("[Product] Waiting for product image to be visible");
            await page.locator("img").first().waitFor({ state: "visible" });
            console.log("[Product] Waiting for network idle");
            await page.waitForLoadState("networkidle");

            const incrementButtons = page.locator(".fi-rs-angle-small-up");
            const decrementButtons = page.locator(".fi-rs-angle-small-down");

            console.log("[Product] Waiting for first increment button to be visible");
            await incrementButtons.first().waitFor({ state: "visible" });
            const flavorCount = await incrementButtons.count();
            console.log(`[Product] Flavor count: ${flavorCount}`);

            for (let j = 0; j < flavorCount; j++) {
                console.log(
                    `[Product] Adjusting quantity for flavor ${j} (first pass)`,
                );
                await incrementButtons.nth(j).click();
                await incrementButtons.nth(j).click();
                await decrementButtons.nth(j).click();
            }

            console.log("[Product] Clicking 'ADD TO CART'");
            await page.getByRole("button", { name: "ADD TO CART" }).click();
            console.log("[Product] Waiting 1.5s after add to cart");
            await page.waitForTimeout(1500);

            // await page.locator(".lable").first().click();
            // await page.waitForTimeout(2000);

            console.log("[Cart] Clicking 'View Cart'");
            await page.getByRole("button", { name: "View Cart" }).click();
            console.log("[Cart] Waiting for network idle");
            await page.waitForLoadState("networkidle");

            const deleteIcon = page.locator(
                "td.jsx-eec4b90b18d4df2e > a.jsx-eec4b90b18d4df2e > i.jsx-eec4b90b18d4df2e",
            );
            const deleteIconCount = await deleteIcon.count();
            console.log(`[Cart] Delete icon count: ${deleteIconCount}`);
            if (deleteIconCount > 0) {
                console.log("[Cart] Deleting first cart item");
                await deleteIcon.first().click();
                console.log("[Cart] Waiting 10s after delete");
                await page.waitForTimeout(10000);
            }

            console.log("[Cart] Clicking custom button to continue shopping");
            await page.locator(".btn.custom-button").nth(0).click();
            console.log("[Cart] Waiting for network idle");
            await page.waitForLoadState("networkidle");

            // Locate the button by its accessible name
            const yesButton = page.getByRole("button", { name: "Yes", exact: true });

            // Optional: If you just want to explicitly wait for it to be visible
            await yesButton.waitFor({ state: "visible" });

            // Or just click it directly (it will automatically wait for it)
            await yesButton.click();

            await page.waitForLoadState("networkidle");
            await page.goto("https://wholesale.dailydosegoods.com/shop");
            console.log(`[Shop] Processing product index ${i}`);
            console.log("[Shop] Waiting for product wrappers to appear");
            await page.waitForSelector(".product-img-action-wrap");
            // const currentProducts = page.locator(".product-img-action-wrap");
            console.log("[Shop] Waiting for first product to be visible");
            await currentProducts.first().waitFor({ state: "visible" });

            console.log(`[Shop] Scrolling product ${i} into view`);
            await currentProducts.nth(i).scrollIntoViewIfNeeded();
            console.log(`[Shop] Clicking product ${i}`);
            await currentProducts.nth(i).click();
            console.log("[Product] Waiting for product image to be visible");
            await page.locator("img").first().waitFor({ state: "visible" });
            console.log("[Product] Waiting for network idle");
            await page.waitForLoadState("networkidle");

            for (let j = 0; j < flavorCount; j++) {
                console.log(
                    `[Product] Adjusting quantity for flavor ${j} (second pass)`,
                );
                await incrementButtons.nth(j).click();
                await incrementButtons.nth(j).click();
                await decrementButtons.nth(j).click();
            }

            console.log("[Product] Clicking 'ADD TO CART' (second time)");
            await page.getByRole("button", { name: "ADD TO CART" }).click();
            console.log("[Product] Waiting 1.5s after add to cart");
            await page.waitForTimeout(1500);

            console.log("[Cart] Clicking 'View Cart' (second time)");
            await page.getByRole("button", { name: "View Cart" }).click();
            console.log("[Cart] Waiting for network idle");
            await page.waitForLoadState("networkidle");

            console.log("[Checkout] Clicking 'Proceed To CheckOut'");
            await page.getByRole("link", { name: "Proceed To CheckOut" }).click();
            await page.waitForTimeout(2000);

            console.log("[Home] Navigating back to Home page");
            await page.goto("https://wholesale.dailydosegoods.com/", {
                waitUntil: "networkidle",
            });
            console.log(`[Home] Finished processing product index ${i}`);
        }
    }
    console.log("[Test] 'Cart page' test completed");
});