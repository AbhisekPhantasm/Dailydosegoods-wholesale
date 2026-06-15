import * as fs from "fs";
import { test, expect, Page } from "@playwright/test";

test("Dailydose Goods Complete Workflow", async ({ page }) => {
  test.setTimeout(1200000); // 20 minutes
  await page.goto("https://wholesale.dailydosegoods.com/");
  await page.waitForTimeout(3000);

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

  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(1000);
  await page.mouse.wheel(1000, 0);

  // 2. All Brands Header Loop
  const brands = ["D8FLIGHT", "HITTZY", "PETS BOTANICALS", "THINK BOTANICALS"];

  for (const brand of brands) {
    console.log(` Processing Brand: ${brand}`);
    console.log(`   - Hovering 'ALL BRANDS'`);
    await page.getByRole("banner").getByText("ALL BRANDS").hover();
    console.log(`   - Selecting ${brand}`);
    await page.getByRole("link", { name: brand, exact: true }).click();
    console.log(` Waiting for page load...`);
    await page.waitForLoadState("load");
    await page.waitForTimeout(3000);
    console.log(`   - Navigating back`);
    await page.goBack();
    console.log(` Done with ${brand}\n`);
  }

  // 3. Search Functionality
  const searchTerm = "D8 Flight";
  console.log(` Starting Search for: "${searchTerm}"`);
  await page.getByPlaceholder("Search for Products").first().fill(searchTerm);
  await page.getByPlaceholder("Search for Products").first().press("Enter");
  console.log(` Moving back...`);
  await page.waitForTimeout(2000);
  await page.goBack();
  console.log(` Search and return sequence finished.`);
  await handleAge();

  // 4. --- Login Section ---
  console.log("Starting Task: Login Nest");
  await page.locator(`//div[3]/a/img`).first().click();
  await page.waitForTimeout(2000);
  await page.waitForLoadState("load");
  await page.waitForTimeout(2000);
  fs.mkdirSync("screenshots/User/Home/login", { recursive: true });
  await page.screenshot({
    path: `screenshots/User/Home/login/login_nest.png`,
    fullPage: true,
  });
  console.log("Finished Task: Login Nest (Screenshot saved)");
  await page.goBack();

  // await page.locator(".svgInject.CartDrawer_userIcon__0XnOA").click();
  // await page.getByRole("link", { name: "Logout" }).click();
  // await page.getByRole("button", { name: "OK" }).click();
  await page.waitForTimeout(500);

  //Join our Community
  const whatsapp = await page.locator(`div.header-wrap > div.header-right > a`);
  if (await whatsapp.isVisible()) {
    await whatsapp.click();
    await page.waitForTimeout(2000);
    await page.close();
    await page.waitForTimeout(2000);
  }

  // 1. Updated Sidebar Data (Mapping Parent -> Sub Links)
  const sidebarData = [
    {
      parent: 'a[href="products?cat=d8flight"]',
      links: [
        "F*ckin Hitter Gummies",
        "F*ckin Hitter Disposables",
        "F*ckin Hitter Doobies",
        "F*ckin Hitter Syrups",
        "F*ckin Hitter Tinctures",
        "F*ckin Hitter Chef's Sauce",
      ],
    },
    {
      parent: "text=HITTZY",
      links: ["HIDDEN HIT", "DISPOSABLE PEN"],
    },
    {
      parent: "text=PETS BOTANICALS",
      links: ["Capsules", "Tinctures", "Topicals"],
    },
    {
      parent: "text=THINK BOTANICALS",
      links: ["Flowers", "Gelcaps", "Gummies", "Topicals"],
    },
    // {
    //   parent: "text=LEGAL HIZE",
    //   links: [
    //     "Syrups",
    //     "Gummies",
    //     "Doobies",
    //     "Tinctures",
    //     "Oil",
    //     "Chef`s Sauce",
    //   ],
    // },
    // {
    //   parent: "text=ZIO",
    //   links: ["ZIO"],
    // },
    // {
    //   parent: "text=SWEET-MARY",
    //   links: ["SWEET-MARY"],
    // },
  ];

  await page.getByText("Browse All Categories").click();
  await page.waitForTimeout(1000);
  for (const category of sidebarData) {
    for (const linkName of category.links) {
      console.log(`Starting Task: ${linkName}`);
      await page.locator(category.parent).first().hover();
      await page.waitForTimeout(1000);
      const link = page
        .getByRole("link", { name: linkName, exact: true })
        .first();

      if (await link.isVisible()) {
        await link.click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(2000);
        const fileName = linkName.toLowerCase().replace(/[^a-z0-9]/gi, "_");
        fs.mkdirSync("screenshots/User/Home/sidebar", { recursive: true });
        await page.screenshot({
          path: `screenshots/User/Home/sidebar/sidebar_${fileName}.png`,
          fullPage: true,
        });
        await page.goBack();
        await page.waitForLoadState("load");
        await page.getByText("Browse All Categories").click();
        await page.waitForTimeout(1000);
      } else {
        console.log(
          `Sub-link not found, attempting to click parent: ${category.parent}`,
        );
        await page.locator(category.parent).first().click();
        await page.goBack();
        await page.getByText("Browse All Categories").click();
      }
      console.log(`Finished Task: ${linkName}`);
    }
  }

  const menuConfigs = [
    {
      name: "D8 Flight",
      headings: [
        "GUMMIES",
        "SYRUPS",
        "TINCTURES",
        "DOOBIES",
        "DISPOSABLES",
        "CHEF'S SAUCE",
        "SHOP ALL",
      ],
      prefix: "D8",
    },
    {
      name: "Think Botanicals",
      headings: ["TOPICALS", "GELCAPS", "GUMMIES", "FLOWERS", "SHOP ALL"],
      prefix: "think",
    },
    {
      name: "Pet's Botanicals",
      headings: ["TOPICALS", "TINCTURES", "CAPSULES", "SHOP ALL"],
      prefix: "pets",
    },
    {
      name: "LegalHize",
      headings: [
        "TEXAS COMPLIANT",
        "GEORGIA COMPLIANT",
        "FLORIDA COMPLIANT",
        "SHOP ALL",
      ],
      prefix: "legal",
    },
  ];

  for (const menu of menuConfigs) {
    for (const heading of menu.headings) {
      console.log(`Processing: ${menu.name} -> ${heading}`);

      await page.goto("https://wholesale.dailydosegoods.com/", {
        waitUntil: "load",
      });

      const nav = page.getByRole("link", { name: menu.name }).first();
      await nav.hover();
      await page.waitForTimeout(1500);

      await page
        .getByRole("heading", { name: heading, level: 5 })
        .first()
        .click();
      await page.waitForLoadState("load");

      const safeName = heading.toLowerCase().replace(/[^a-z0-9]/gi, "_");
      fs.mkdirSync("screenshots/User/Home/menu", { recursive: true });
      await page.screenshot({
        path: `screenshots/User/Home/menu/${menu.prefix}_menu_${safeName}.png`,
        fullPage: true,
      });

      console.log(`Saved: ${heading}`);
    }
  }

  const header = ['Shop', 'Compliant Shop', 'About', 'Contact', 'Blog']
  for (const heading of header) {
    console.log(`Processing: ${heading}`);
    await page.getByRole('link', { name: heading }).first().click();
    await page.waitForLoadState('networkidle');
    await page.locator('img').first().waitFor({ state: "visible" });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `screenshots/Guest/home/${heading}.png`, fullPage: true });
    await page.goBack();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
  }

  // 8. Home Page Slider Loop
  console.log('Navigating to Home...');
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();

  const sliderLocator = page.locator('.single-hero-slider.single-animation-wrap');
  const slideCount = await sliderLocator.count();
  console.log(`Found ${slideCount} slides to process.`);

  for (let i = 0; i < slideCount; i++) {
    console.log(`Checking Slide #${i + 1} of ${slideCount}`);
    const currentSlide = sliderLocator.nth(i);
    const isEmailSlide = await currentSlide.locator('input[type="email"], button:has-text("Subscribe"), button:has-text("Sign Up")').count() > 0;
    if (isEmailSlide) {
      console.log(`Skipping Slide #${i + 1} (Email Subscription Slide)`);
      continue;
    }
    console.log(`Processing Content Slide #${i + 1}`);
    for (let j = 0; j < i; j++) {
      const nextBtn = page.locator('.slider-btn.slider-next').first();
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
        await page.waitForTimeout(800);
      }
    }
    await currentSlide.waitFor({ state: 'visible' });
    try {
      await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 8000 }).catch(() => { }), currentSlide.click({ force: true })]);
      console.log(`Opened: ${page.url()}`);
      await page.waitForTimeout(2000);
      await page.locator('img').first().waitFor({ state: "visible" });
      await page.goBack();
      await page.waitForLoadState('networkidle');
    } catch (error: any) {
      console.log(`Could not process slide #${i + 1}: ${error.message}`);
    }
  }

  console.log('Finished processing all relevant slides.');

  //Images Interaction
  const locator = page.locator(
    ".banner-img.wow.animate__animated.animate__fadeInUp",
  );
  const count = await locator.count();
  for (let i = 0; i < count; i++) {
    const element = locator.nth(i);
    await element.click();
    await page.waitForLoadState("load");
    await page.waitForTimeout(2000);
    fs.mkdirSync("screenshots/Guest/Home/banners", { recursive: true });
    await page.screenshot({
      path: `screenshots/Guest/Home/banners/screenshot_banner_${i}.png`,
      fullPage: true,
    });
    console.log(`Took screenshot of image ${i + 1}`);
    await page.goBack();
    await page.waitForLoadState("domcontentloaded");
    await page.waitForTimeout(2000);
  }

  //Featured Categories
  console.log("Starting Figure Interaction Loop...");

  for (let i = 1; i <= 6; i++) {
    console.log(`Processing Figure #${i} of 6`);

    const xpath = `xpath=/html/body/div[1]/div/main/div[2]/section[4]/div/div/div/div/div/div[${i}]/figure`;
    const figure = page.locator(xpath);

    try {
      await figure.waitFor({ state: "attached", timeout: 3000 });
      await figure.scrollIntoViewIfNeeded();

      console.log(`Clicking figure ${i}...`);
      await Promise.all([
        page
          .waitForLoadState("domcontentloaded", { timeout: 7000 })
          .catch(() => { }),
        figure.dispatchEvent("click"),
      ]);
      await page.waitForTimeout(3000);
      await page.reload();
      await page.locator('img').first().waitFor({ state: "visible" });
      await page.waitForTimeout(5000);
      fs.mkdirSync("screenshots/Guest/Home/figures", { recursive: true });
      await page.screenshot({
        path: `screenshots/Guest/Home/figures/figure_pos_${i}.png`,
      });

      console.log("Returning to home...");
      await page.goBack();
      await page.waitForLoadState("domcontentloaded");
    } catch (error: any) {
      console.log(`Skipping index ${i}: ${error.message}`);
    }
  }

  console.log("Loop completed.");

  await page.waitForTimeout(1000);
  await page.waitForLoadState("domcontentloaded");

  // View ALL button
  const elements = page.locator('.text-decoration-underline.text-dark');
  const elementCount = await elements.count();

  for (let i = elementCount - 1; i >= 0; i--) {
    const currentElement = elements.nth(i);
    const expectedHref = await currentElement.getAttribute('href');

    await currentElement.scrollIntoViewIfNeeded();

    try {
      await Promise.all([page.waitForLoadState('domcontentloaded'), currentElement.click()]);
      await page.waitForTimeout(1500);
      await page.reload();
      await page.waitForTimeout(5000)

      const currentUrl = page.url();
      const pageTitle = await page.title();
      const isErrorPage = pageTitle.includes("404") || pageTitle.toLowerCase().includes("not found") || pageTitle.toLowerCase().includes("error");

      if (expectedHref && currentUrl.includes(expectedHref) && !isErrorPage) {
        console.log(`Index ${i}: URL matches and verified successfully -> ${currentUrl}`);
      } else if (!isErrorPage) {
        console.log(`Index ${i}: Page loaded, but URL (${currentUrl}) does not explicitly match href (${expectedHref})`);
      } else {
        console.error(`Index ${i}: Error page detected at ${currentUrl}`);
      }

    } catch (error: any) {
      console.error(`Index ${i}: Navigation failed. Error: ${error.message}`);
    }

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('domcontentloaded');
  }

  // Single Strip Banner
  console.log("Starting Task: Single Strip banner");
  await page.getByRole("img", { name: "singleStrip" }).click();
  await page.waitForTimeout(2000);
  fs.mkdirSync("screenshots/Guest/Home", { recursive: true });
  await page.screenshot({ path: "screenshots/Guest/Home/single_strip.png" });
  console.log("Finished Task: Single Strip banner (Screenshot saved)");
  await page.goBack();
  await page.goto('https://wholesale.dailydosegoods.com/')
  await page.waitForTimeout(2000);

  // "Know More" Button
  const KNOW_MORE_IDLE_LIMIT = 120000;

  const knowMoreTask = async () => {
    console.log("Starting Task: Know More button");
    await page.getByRole("button", { name: "Know More" }).click();
    await page.waitForTimeout(2000);
    await page.screenshot({
      path: "screenshots/Guest/Home/Know_More_button.png",
    });
    console.log("Finished Task: Know More button (Screenshot saved)");
    await page.goBack();
    await page.waitForTimeout(2000);
  };

  let knowMoreWatchdog: ReturnType<typeof setTimeout>;
  const knowMoreIdle = new Promise<"TIMEOUT">((resolve) => {
    knowMoreWatchdog = setTimeout(
      () => resolve("TIMEOUT"),
      KNOW_MORE_IDLE_LIMIT,
    );
  });

  try {
    const result = await Promise.race([knowMoreTask(), knowMoreIdle]);
    if (result === "TIMEOUT") {
      console.log("Know More button idle > 2 mins — recovering via goBack().");
      await page.goBack().catch(() => { });
      await page.waitForLoadState("load").catch(() => { });
    }
  } catch (error: any) {
    console.log(`Error on Know More button: ${error.message}`);
    await page.goBack().catch(() => { });
    await page.waitForLoadState("load").catch(() => { });
  } finally {
    clearTimeout(knowMoreWatchdog!);
  }

  // Email Subscription
  console.log("Starting Task: Email subscription");
  await page.getByPlaceholder("Your email address").fill("test@gmail.com");
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: "screenshots/Guest/Home/Email_subscription.png",
  });
  console.log("Finished Task: Email subscription (Screenshot saved)");

  // 9. Footer Links Loop

  for (let divPos = 2; divPos <= 3; divPos++) {
    for (let liPos = 1; liPos <= 5; liPos++) {
      const xpath = `//div[position()=${divPos}]/ul[position()=1]/li[position()=${liPos}]/a[position()=1]/p[position()=1]`;
      const link = page.locator(xpath);
      if ((await link.count()) > 0) {
        const linkText = await link.innerText();
        console.log(
          `Starting Task: Clicking ${linkText} (Div:${divPos}, Li:${liPos})`,
        );

        await link.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await link.click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(2000);
        const fileName = `footer_div${divPos}_li${liPos}`;
        fs.mkdirSync("screenshots/Guest/Home/footer", { recursive: true });
        await page.screenshot({
          path: `screenshots/Guest/Home/footer/${fileName}.png`,
          fullPage: true,
        });

        console.log(`Finished Task: ${linkText} (Screenshot saved)`);
        await page.goBack();
        await page.waitForLoadState("load");
        await page.waitForTimeout(1000);
      }
    }
  }

  const linkCount = await page.locator("//div[4]/div/a").count();

  for (let i = 1; i <= linkCount; i++) {
    console.log(`Processing Link #${i}`);
    const [newPage] = await Promise.all([
      page.context().waitForEvent("page"),
      page.locator(`//div[4]/div/a[${i}]`).click(),
    ]);
    await newPage.waitForLoadState("load");
    await newPage.waitForTimeout(2000);
    fs.mkdirSync("screenshots/Guest/Home/external_tabs", { recursive: true });
    await newPage.screenshot({
      path: `screenshots/Guest/Home/external_tabs/external_tab_${i}.png`,
      fullPage: true,
    });
    await newPage.close();
    console.log(`Closed Tab #${i}. Returning to main workflow.`);
    await page.waitForTimeout(1000);
  }

  const disclaimerLocator = page.locator(".col-xl-8.col-lg-12.col-md-12.mb-15");
  const disclaimerText = await disclaimerLocator.innerText();
  console.log("--- FDA Disclaimer Text ---");
  console.log(disclaimerText);
  console.log("---------------------------");

  await page.goto("https://wholesale.dailydosegoods.com/");
});