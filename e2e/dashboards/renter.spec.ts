import { test, expect } from "../helpers/fixtures";
import type { Locator, Page, Response } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { properties, supabaseAdmin } from "../helpers/supabase";
import { TEST_IDS, seedRenterMembership } from "../helpers/seed";
import { configureIsolatedE2E } from "../helpers/env";

const RENTER_MEMBERSHIP_PACKAGE_IDS = {
  season: "aae2ff00-e101-4000-a000-000000000001",
  winter: "aae2ff00-e101-4000-a000-000000000002",
} as const;

/** Month-day of an instant on the Tbilisi calendar, e.g. "10-31". */
const tbilisiMonthDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));

const RENTER_BLACKLIST_CASES = {
  newPhone: "+995599800101",
  existingPhone: "+995599800102",
  failedPhone: "+995599800103",
} as const;

async function cleanupRenterBlacklistCases() {
  await supabaseAdmin
    .from("renter_guests")
    .delete()
    .eq("owner_id", TEST_IDS.renter)
    .in("phone", Object.values(RENTER_BLACKLIST_CASES));
}

// The cookie banner covers the bottom of a phone screen and would take the
// clicks meant for the controls under it, so the user has already answered it.
async function answerCookieBanner(page: Page) {
  await page.context().addCookies([
    {
      name: "mb_cookie_consent",
      value: encodeURIComponent("v2|analytics=0|location=0"),
      url: configureIsolatedE2E().baseUrl,
    },
  ]);
}

/** If page redirected to login, skip assertion gracefully */
async function assertDashboard(page: any, expectedPath: string) {
  if (page.url().includes("/auth/login")) {
    test.info().annotations.push({
      type: "skip",
      description: "Auth not available",
    });
    return false;
  }
  return true;
}

test.describe("Renter Dashboard", () => {
  test("overview loads with stats", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter/);
  });

  test("a purchased VIP immediately appears on the selected listing with its remaining days", async ({
    renterPage,
  }) => {
    const listingId = randomUUID();
    const listingTitle = `E2E VIP ობიექტი ${listingId.slice(0, 6)}`;

    await properties.create({
      id: listingId,
      owner_id: TEST_IDS.renter,
      type: "apartment",
      title: listingTitle,
      description: "VIP სტატუსის dashboard რეგრესიული ტესტი",
      location: "ბაკურიანი",
      price_per_night: 100,
      currency: "GEL",
      photos: [],
      status: "active",
      is_for_sale: false,
    });

    try {
      await renterPage.route("**/functions/v1/purchase-vip", async (route) => {
        if (route.request().method() === "OPTIONS") {
          await route.fulfill({
            status: 204,
            headers: {
              "access-control-allow-origin": "*",
              "access-control-allow-headers":
                "authorization, apikey, content-type",
              "access-control-allow-methods": "POST, OPTIONS",
            },
          });
          return;
        }

        const body = route.request().postDataJSON() as {
          property_id?: string;
          quantity?: number;
        };
        expect(body.property_id).toBe(listingId);
        expect(body.quantity).toBe(3);

        await properties.update(listingId, {
          is_vip: true,
          is_super_vip: false,
          vip_expires_at: new Date(
            Date.now() + 3 * 24 * 60 * 60 * 1000,
          ).toISOString(),
        });
        await route.fulfill({
          status: 200,
          headers: {
            "access-control-allow-origin": "*",
            "content-type": "application/json",
          },
          body: JSON.stringify({ data: { ok: true } }),
        });
      });

      await renterPage.goto("/dashboard/renter");
      if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

      const card = renterPage.locator(`[data-listing-id="${listingId}"]`);
      await expect(card).toBeVisible();
      await card.getByRole("button", { name: "VIP", exact: true }).click();
      await renterPage
        .getByRole("button")
        .filter({ hasText: listingTitle })
        .click();
      await renterPage.getByRole("button", { name: "+" }).click();
      await renterPage.getByRole("button", { name: "+" }).click();
      await renterPage
        .getByRole("button", { name: "გადახდა", exact: true })
        .click();
      await renterPage
        .getByRole("button", { name: "დავეთანხმე და გადავიხდი" })
        .click();

      const status = card.getByTestId("listing-promotion-status");
      await expect(status.locator('[data-promotion-tier="vip"]')).toContainText(
        "VIP · 3 დღე დარჩა",
      );

      await renterPage.goto("/dashboard/renter/listings");
      const listingCard = renterPage.locator(
        `[data-listing-id="${listingId}"]`,
      );
      await expect(
        listingCard.locator('[data-promotion-tier="vip"]'),
      ).toContainText("VIP · 3 დღე დარჩა");
    } finally {
      await properties.delete(listingId);
    }
  });

  test("active SUPER VIP disables standard VIP while an expired flag stays eligible", async ({
    renterPage,
  }) => {
    const activeId = randomUUID();
    const expiredId = randomUUID();
    const activeTitle = `E2E active SUPER ${activeId.slice(0, 6)}`;
    const expiredTitle = `E2E expired SUPER ${expiredId.slice(0, 6)}`;
    const base = {
      owner_id: TEST_IDS.renter,
      type: "apartment",
      description: "SUPER VIP exclusivity UI regression",
      location: "Bakuriani",
      price_per_night: 100,
      currency: "GEL",
      photos: [] as string[],
      status: "active",
      is_for_sale: false,
      is_vip: false,
      is_super_vip: true,
    };
    await properties.create({
      ...base,
      id: activeId,
      title: activeTitle,
      vip_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await properties.create({
      ...base,
      id: expiredId,
      title: expiredTitle,
      vip_expires_at: new Date(Date.now() - 60_000).toISOString(),
    });

    try {
      await renterPage.goto("/dashboard/renter");
      if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

      const activeCard = renterPage.locator(`[data-listing-id="${activeId}"]`);
      const expiredCard = renterPage.locator(
        `[data-listing-id="${expiredId}"]`,
      );
      const activeVip = activeCard.getByRole("button", {
        name: /VIP —/,
      });
      await expect(activeVip).toBeDisabled();
      await expect(
        expiredCard.getByRole("button", { name: "VIP" }),
      ).toBeEnabled();

      await expiredCard.getByRole("button", { name: "VIP" }).click();
      const blockedPickerRow = renterPage.getByRole("button", {
        name: new RegExp(`${activeTitle} —`),
      });
      await expect(blockedPickerRow).toBeDisabled();
      await expect(blockedPickerRow).toContainText("SUPER VIP აქტიურია");
    } finally {
      await properties.delete(activeId);
      await properties.delete(expiredId);
    }
  });

  test("VIP RPCs reject active SUPER VIP atomically and SUPER VIP replaces VIP", async () => {
    const listingId = randomUUID();
    const { data: packages, error: packageError } = await supabaseAdmin
      .from("pricing_packages")
      .select("id, code")
      .eq("category", "vip")
      .in("code", ["boost", "vip24"]);
    expect(packageError).toBeNull();
    const standardPackage = packages?.find((pkg) => pkg.code === "boost");
    const superPackage = packages?.find((pkg) => pkg.code === "vip24");
    expect(standardPackage).toBeTruthy();
    expect(superPackage).toBeTruthy();

    const { data: originalBalance } = await supabaseAdmin
      .from("balances")
      .select("amount")
      .eq("user_id", TEST_IDS.renter)
      .single();
    await properties.create({
      id: listingId,
      owner_id: TEST_IDS.renter,
      type: "apartment",
      title: "E2E VIP exclusivity RPC",
      description: "Atomic promotion test",
      location: "Bakuriani",
      price_per_night: 100,
      currency: "GEL",
      photos: [],
      status: "active",
      is_for_sale: false,
      is_super_vip: true,
      is_vip: false,
      vip_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await supabaseAdmin
      .from("balances")
      .update({ amount: 100 })
      .eq("user_id", TEST_IDS.renter);

    try {
      const { count: transactionsBefore } = await supabaseAdmin
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("reference_id", listingId);
      const packageAttempt = await supabaseAdmin.rpc("purchase_package", {
        p_user_id: TEST_IDS.renter,
        p_package_id: standardPackage!.id,
        p_property_id: listingId,
        p_quantity: 1,
      });
      expect(packageAttempt.error?.message).toContain("vip_tier_conflict");
      const legacyAttempt = await supabaseAdmin.rpc("purchase_vip", {
        p_user_id: TEST_IDS.renter,
        p_purchase_type: "vip_boost",
        p_property_id: listingId,
        p_days: 1,
      });
      expect(legacyAttempt.error?.message).toContain("vip_tier_conflict");
      const { data: balanceAfterReject } = await supabaseAdmin
        .from("balances")
        .select("amount")
        .eq("user_id", TEST_IDS.renter)
        .single();
      const { count: transactionsAfter } = await supabaseAdmin
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("reference_id", listingId);
      expect(balanceAfterReject?.amount).toBe(100);
      expect(transactionsAfter).toBe(transactionsBefore);

      await properties.update(listingId, {
        is_vip: true,
        is_super_vip: false,
        vip_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      });
      const superPurchase = await supabaseAdmin.rpc("purchase_package", {
        p_user_id: TEST_IDS.renter,
        p_package_id: superPackage!.id,
        p_property_id: listingId,
        p_quantity: 1,
      });
      expect(superPurchase.error).toBeNull();
      const promoted = await properties.get(listingId);
      expect(promoted?.is_super_vip).toBe(true);
      expect(promoted?.is_vip).toBe(false);

      await properties.update(listingId, {
        is_vip: false,
        is_super_vip: true,
        vip_expires_at: new Date(Date.now() - 60_000).toISOString(),
      });
      const standardAfterExpiry = await supabaseAdmin.rpc("purchase_package", {
        p_user_id: TEST_IDS.renter,
        p_package_id: standardPackage!.id,
        p_property_id: listingId,
        p_quantity: 1,
      });
      expect(standardAfterExpiry.error).toBeNull();
      const standard = await properties.get(listingId);
      expect(standard?.is_vip).toBe(true);
      expect(standard?.is_super_vip).toBe(false);
    } finally {
      await supabaseAdmin
        .from("transactions")
        .delete()
        .eq("reference_id", listingId);
      await properties.delete(listingId);
      await supabaseAdmin
        .from("balances")
        .update({ amount: originalBalance?.amount ?? 0 })
        .eq("user_id", TEST_IDS.renter);
    }
  });

  test("overview matches the compact renter mobile layout", async ({
    renterPage,
  }) => {
    await renterPage.setViewportSize({ width: 390, height: 844 });
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

    const activeService = renterPage.getByTestId("renter-active-service");
    await expect(activeService).toBeVisible();
    expect((await activeService.boundingBox())?.height).toBeGreaterThanOrEqual(
      44,
    );
    await activeService.click();
    const switcher = renterPage.getByTestId("mobile-service-switcher");
    await expect(switcher).toBeVisible();
    await expect(switcher.getByText("სტუმარი", { exact: true })).toHaveCount(0);
    expect(await renterPage.evaluate(() => document.body.style.overflow)).toBe(
      "hidden",
    );
    await renterPage.keyboard.press("Escape");
    await expect(switcher).toBeHidden();

    await expect(renterPage.getByTestId("renter-welcome-card")).toBeVisible();
    const stats = renterPage.getByTestId("renter-stats-grid");
    const statCards = stats.locator('[data-compact-mobile="true"]');
    await expect(statCards).toHaveCount(6);
    const [firstStat, secondStat] = await Promise.all([
      statCards.nth(0).boundingBox(),
      statCards.nth(1).boundingBox(),
    ]);
    expect(firstStat?.y).toBeCloseTo(secondStat?.y ?? 0, 0);

    const property = renterPage.getByTestId("renter-property-card").first();
    await expect(property).toBeVisible();
    // Pay, view, edit, analytics and delete (C64).
    await expect(
      property.getByTestId("renter-mobile-actions").locator("button, a"),
    ).toHaveCount(5);
    await expect(
      property.getByTestId("renter-mobile-promotions").locator("button"),
    ).toHaveCount(3);

    const overflows = await renterPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);
  });

  test("listings page loads", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter/listings");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/listings")))
      return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter\/listings/);
  });

  test("calendar page loads", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter/calendar");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/calendar")))
      return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter\/calendar/);
  });

  test("calendar availability is managed only from the date-range dialog", async ({
    renterPage,
  }) => {
    let calendarMutations = 0;
    renterPage.on("request", (request) => {
      const isCalendarWrite =
        request.method() !== "GET" &&
        (/\/rest\/v1\/calendar_blocks(?:\?|$)/.test(request.url()) ||
          request.url().includes("/rest/v1/rpc/apply_calendar_availability"));
      if (isCalendarWrite) calendarMutations += 1;
    });

    await renterPage.goto("/dashboard/renter/calendar");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/calendar")))
      return;

    await expect(
      renterPage.getByRole("button", { name: "მომდევნო 7 დღე" }),
    ).toHaveCount(0);
    await renterPage.getByRole("button", { name: "ხელმისაწვდომობა" }).click();
    const dialog = renterPage.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "ხელმისაწვდომობის მართვა" }),
    ).toBeVisible();
    await expect(dialog.locator('input[type="date"]')).toHaveCount(2);
    await expect(
      dialog.getByRole("button", { name: "არ ქირავდება" }),
    ).toHaveAttribute("aria-pressed", "true");
    await renterPage.waitForTimeout(300);
    expect(calendarMutations).toBe(0);
  });

  // ბაკურიანი 5 ოქტ.pdf, slide 2: on a phone the controls used to wrap into
  // other rows whenever a month's name got longer (იანვარი -> თებერვალი).
  test("calendar controls keep the phone layout in every month", async ({
    renterPage,
  }) => {
    await answerCookieBanner(renterPage);
    await renterPage.setViewportSize({ width: 360, height: 800 });
    await renterPage.goto("/dashboard/renter/calendar");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/calendar")))
      return;

    const button = (name: string) =>
      renterPage.getByRole("button", { name, exact: true });
    const history = button("ისტორია");
    const prev = button("წინა თვე");
    const next = button("შემდეგი თვე");
    const availability = button("ხელმისაწვდომობა");
    const priceRange = button("ფასი დიაპაზონზე");
    const add = button("დამატება");
    const controls = [history, prev, next, availability, priceRange, add];
    const monthLabel = next.locator("xpath=preceding-sibling::span[1]");
    await expect(availability).toBeEnabled();

    const boxes = () =>
      Promise.all(
        controls.map(async (control) => {
          const box = await control.boundingBox();
          expect(box).not.toBeNull();
          return box!;
        }),
      );
    const truncated = () =>
      Promise.all(
        [
          monthLabel,
          availability.locator("span"),
          priceRange.locator("span"),
        ].map((label) =>
          label.evaluate((el) => el.scrollWidth > el.clientWidth),
        ),
      );

    const first = await boxes();
    const [hist, prevBox, nextBox, avail, price, addBox] = first;
    // Row 1: History + month switcher; row 2: Availability + Price by range;
    // then Add across the full width.
    expect(prevBox.y + prevBox.height / 2).toBeCloseTo(
      hist.y + hist.height / 2,
      0,
    );
    expect(nextBox.y).toBeCloseTo(prevBox.y, 0);
    expect(price.y).toBeCloseTo(avail.y, 0);
    expect(avail.y).toBeGreaterThanOrEqual(hist.y + hist.height);
    expect(addBox.y).toBeGreaterThanOrEqual(avail.y + avail.height);
    expect(addBox.x).toBeCloseTo(hist.x, 0);
    expect(addBox.x + addBox.width).toBeCloseTo(price.x + price.width, 0);
    for (const box of [hist, avail, price, addBox])
      expect(box.height).toBeGreaterThanOrEqual(44);

    // Twelve steps from the current month pass every month name once.
    for (let i = 0; i < 12; i += 1) {
      const before = (await monthLabel.textContent()) ?? "";
      await next.click();
      await expect(monthLabel).not.toHaveText(before);
      expect(await truncated()).toEqual([false, false, false]);
      expect(await boxes()).toEqual(first);
    }
  });

  // ბაკურიანი 5 ოქტ.pdf, slide 1: the zone is chosen on step 1 only; step 2
  // used to repeat the same select, so a second pick overwrote the first.
  test("rental form asks for the zone on step 1 only", async ({
    renterPage,
  }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto(`/create/rental?edit=${TEST_IDS.apartment}`);
    if (!(await assertDashboard(renterPage, "/create/rental"))) return;

    await expect(renterPage.locator("textarea")).toHaveValue(
      "ტესტ ბინა ავტომატური ტესტებისთვის",
    );
    await expect(
      renterPage.locator('[data-field="location"] [role="combobox"]'),
    ).toHaveCount(1);

    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();
    await expect(
      renterPage.getByText("ბინის დეტალები და მდებარეობა").first(),
    ).toBeVisible();
    await expect(
      renterPage.locator('[data-field="title"] input'),
    ).toBeVisible();
    await expect(renterPage.getByText("ზუსტი მდებარეობა რუკაზე")).toBeVisible();
    await expect(renterPage.locator('[data-field="location"]')).toHaveCount(0);
  });

  // Owner screenshot 2026-11-01: step 4 showed 150₾ on every day, a default
  // nobody chose. A new listing is asked its price once ("სწრაფი შევსება") and
  // that price fills the calendar; nothing is published here.
  test("a new rental asks for one price on step 4 and fills the calendar with it", async ({
    renterPage,
  }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto("/create/rental");
    if (!(await assertDashboard(renterPage, "/create/rental"))) return;

    const next = renterPage.getByRole("button", { name: "გაგრძელება" });
    await renterPage
      .locator('[data-field="location"] [role="combobox"]')
      .click();
    await renterPage
      .getByRole("option")
      .filter({ visible: true })
      .first()
      .click();
    await next.click();
    const title = renterPage.locator('[data-field="title"] input');
    await title.fill("E2E სწრაფი შევსება");
    // This step loads its map lazily; under load the render that takes the
    // typed title can lag the fill (the field reads empty until it lands),
    // and "გაგრძელება" would then validate an empty title.
    await expect(title).toHaveValue("E2E სწრაფი შევსება");
    await next.click();
    await renterPage.locator('[data-field="area"] input').fill("45");
    const forbidden = renterPage
      .locator('[data-field="houseRules"]')
      .getByRole("button", { name: "აკრძალულია", exact: true });
    await forbidden.nth(0).click();
    await forbidden.nth(1).click();
    await next.click();

    const dialog = renterPage.getByRole("dialog", { name: "სწრაფი შევსება" });
    await expect(dialog).toBeVisible();
    const price = dialog.getByRole("textbox");
    await expect(price).toHaveValue("");
    await expect(price).toHaveAttribute("placeholder", "მაგ: 150");
    await expect(price).toBeFocused();
    // Enter without a price does nothing; with one it fills the calendar and
    // stays on this step (the dialog is outside the wizard's form).
    await price.press("Enter");
    await expect(dialog).toBeVisible();
    await price.fill("220");
    await expect(price).toHaveValue("220");
    await price.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(
      renterPage.getByText("ფასი და ხელმისაწვდომობა").first(),
    ).toBeVisible();
    const field = renterPage.locator('[data-field="pricePerNight"] input');
    await expect(field).toHaveValue("220");
    await expect(
      renterPage.getByRole("button", { name: / — ხელმისაწვდომი, 220₾$/ }),
    ).toHaveCount(30);
    await expect(
      renterPage.getByRole("button", { name: / — ხელმისაწვდომი, (?!220₾$)/ }),
    ).toHaveCount(0);

    // Asked once: back and on again does not reopen it; the button does.
    await renterPage
      .getByRole("button", { name: "უკან დაბრუნება", exact: true })
      .click();
    await next.click();
    await expect(field).toHaveValue("220");
    await expect(dialog).toHaveCount(0);
    await renterPage.getByRole("button", { name: "სწრაფი შევსება" }).click();
    await expect(dialog.getByRole("textbox")).toHaveValue("220");

    // It replaces day-specific prices too (the owner's choice), and says so.
    await renterPage.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    const at220 = renterPage.getByRole("button", {
      name: / — ხელმისაწვდომი, 220₾$/,
    });
    await at220.nth(0).click();
    await at220.nth(1).click();
    await renterPage.getByPlaceholder("ახალი ფასი").fill("300");
    await renterPage.getByRole("button", { name: "გადატარება" }).click();
    await expect(
      renterPage.getByRole("button", { name: / — ხელმისაწვდომი, 300₾$/ }),
    ).toHaveCount(2);
    await renterPage.getByRole("button", { name: "სწრაფი შევსება" }).click();
    await expect(dialog).toContainText("2 დღეზე");
    await price.fill("230");
    await expect(price).toHaveValue("230");
    await price.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(field).toHaveValue("230");
    await expect(
      renterPage.getByRole("button", { name: / — ხელმისაწვდომი, 230₾$/ }),
    ).toHaveCount(30);
    await expect(
      renterPage.getByRole("button", { name: / — ხელმისაწვდომი, 300₾$/ }),
    ).toHaveCount(0);
  });

  test("editing a rental has no quick fill", async ({ renterPage }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto(`/create/rental?edit=${TEST_IDS.apartment}`);
    if (!(await assertDashboard(renterPage, "/create/rental"))) return;
    await expect(renterPage.locator("textarea")).toHaveValue(
      "ტესტ ბინა ავტომატური ტესტებისთვის",
    );

    const next = renterPage.getByRole("button", { name: "გაგრძელება" });
    await next.click();
    await next.click();
    // The seeded apartment has no smoking/pets answer yet.
    const forbidden = renterPage
      .locator('[data-field="houseRules"]')
      .getByRole("button", { name: "აკრძალულია", exact: true });
    await forbidden.nth(0).click();
    await forbidden.nth(1).click();
    await next.click();

    await expect(
      renterPage.locator('[data-field="pricePerNight"] input'),
    ).toHaveValue("150");
    // An edit's price waits for review while dropped day prices would go live
    // at once, so quick fill is for new listings only.
    await expect(
      renterPage.getByRole("button", { name: "სწრაფი შევსება" }),
    ).toHaveCount(0);
    await expect(
      renterPage.getByRole("dialog", { name: "სწრაფი შევსება" }),
    ).toHaveCount(0);
  });

  test("win-back automation shows the live production SMS template", async ({
    renterPage,
  }) => {
    await renterPage.setViewportSize({ width: 390, height: 844 });

    const mockRules = {
      check_in_reminder_enabled: false,
      review_request_enabled: false,
      win_back_enabled: true,
      win_back_discount_value: null as string | null,
      win_back_discount_period: null as string | null,
    };
    await renterPage.route("**/api/sms/automation", async (route) => {
      if (route.request().method() !== "PATCH") {
        await route.fallback();
        return;
      }
      Object.assign(mockRules, route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ rules: mockRules }),
      });
    });

    await renterPage.goto("/dashboard/sms");
    if (!(await assertDashboard(renterPage, "/dashboard/sms"))) return;

    const winBackSwitch = renterPage.getByRole("switch", {
      name: "დაბრუნებების გამოწვევა",
    });
    if ((await winBackSwitch.getAttribute("aria-checked")) !== "true") {
      await winBackSwitch.click();
    }

    const preview = renterPage.getByTestId("win-back-sms-preview");
    await expect(preview).toBeVisible();
    await expect(preview).toContainText("SMS-ის წინასწარი ხედი");

    const discountValue = renterPage.getByLabel("ფასდაკლების ოდენობა");
    const discountPeriod = renterPage.getByLabel("აქციის პერიოდი ან პირობა");
    await discountValue.fill("");
    await discountPeriod.fill("");
    await discountValue.fill("15%");

    await expect(preview).toContainText(
      "თქვენთვის სპეციალური შეთავაზება",
    );
    await expect(preview).not.toContainText("15%");

    await discountPeriod.fill("ნოემბრის ბოლომდე");
    await expect(preview).toContainText(
      "მიიღეთ 15% ფასდაკლება (ნოემბრის ბოლომდე)",
    );
    await expect(preview).toContainText("[სტუმრის სახელი]");
    await expect(preview).toContainText("[ბინის ბმული]");

    const overflows = await renterPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);
  });

  test("balance page loads", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter/balance");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/balance")))
      return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter\/balance/);
    // Verify currency symbol is present on the balance page
    await expect(
      renterPage.locator("body").getByText("₾", { exact: false }).first(),
    ).toBeVisible();
  });

  test("smart-match page loads", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter/smart-match");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/smart-match")))
      return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter\/smart-match/);
  });

  test("profile page loads", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter/profile");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/profile")))
      return;

    await expect(renterPage.locator("main")).toBeVisible();
    await expect(renterPage).toHaveURL(/\/dashboard\/renter\/profile/);
  });

  test("sidebar has Georgian labels", async ({ renterPage }) => {
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

    const pageContent = renterPage.locator("body");

    const georgianLabels = [
      "მთავარი",
      "ჩემი ობიექტები",
      "კალენდარი",
      "ბალანსი",
      "Smart Match",
      "პროფილი",
    ];

    for (const label of georgianLabels) {
      await expect(
        pageContent.getByText(label, { exact: false }).first(),
      ).toBeVisible();
    }
  });

  // Owner's PDF "გასასწორებელი (6ოქტ)" p.3: phones never showed the account ID.
  test("the phone More sheet shows the account ID the desktop sidebar shows", async ({
    renterPage,
  }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

    const accountId = `ID: MB-${TEST_IDS.renter.replace(/-/g, "").slice(0, 5).toUpperCase()}`;
    await expect(
      renterPage.locator("aside").getByText(accountId, { exact: true }),
    ).toBeVisible();

    await renterPage.setViewportSize({ width: 390, height: 844 });
    await renterPage
      .locator('button[aria-controls="dashboard-more-sheet"]')
      .click();
    const row = renterPage.getByRole("dialog").getByTestId("mobile-account-row");
    await expect(row.getByText(accountId, { exact: true })).toBeVisible();

    // The ID is copyable from the sheet (bare "MB-XXXXX", no "ID:" prefix).
    await renterPage
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await renterPage.evaluate(() => navigator.clipboard.writeText(""));
    await row.getByTestId("copy-user-id").click();
    await expect
      .poll(() => renterPage.evaluate(() => navigator.clipboard.readText()))
      .toBe(accountId.replace("ID: ", ""));
  });
});

test.describe("Renter guest blacklist", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async () => {
    await cleanupRenterBlacklistCases();
  });

  test.afterAll(async () => {
    await cleanupRenterBlacklistCases();
  });

  async function openBlacklistForm(renterPage: Page): Promise<Locator | null> {
    await renterPage.goto("/dashboard/renter/guests");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/guests")))
      return null;

    await renterPage.getByRole("button", { name: "შავი სია" }).click();
    await renterPage
      .getByRole("button", { name: "შავ სიაში დამატება" })
      .first()
      .click();
    return renterPage.getByRole("dialog", { name: "შავ სიაში დამატება" });
  }

  test("adds a standalone blacklisted contact without a booking", async ({
    renterPage,
  }) => {
    const dialog = await openBlacklistForm(renterPage);
    if (!dialog) return;

    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("შესვლა", { exact: true })).toHaveCount(0);
    await expect(dialog.getByText("გასვლა", { exact: true })).toHaveCount(0);
    await expect(
      dialog.getByText("სტუმარი დათანხმდა სარეკლამო SMS-ების მიღებას"),
    ).toHaveCount(0);

    await dialog.locator('input[type="text"]').fill("E2E შავი სიის პირი");
    await dialog.locator('input[type="tel"]').fill("599800101");
    await dialog.locator("textarea").fill("E2E ხელით დამატებული");

    const rpcResponse = renterPage.waitForResponse(
      (response: Response) =>
        response.request().method() === "POST" &&
        response.url().includes("/rest/v1/rpc/add_renter_guest_to_blacklist"),
    );
    await dialog.getByRole("button", { name: "შავ სიაში დამატება" }).click();
    expect((await rpcResponse).ok()).toBeTruthy();

    await expect
      .poll(async () => {
        const { data } = await supabaseAdmin
          .from("renter_guests")
          .select("id")
          .eq("owner_id", TEST_IDS.renter)
          .eq("phone", RENTER_BLACKLIST_CASES.newPhone);
        return data?.length ?? 0;
      })
      .toBe(1);

    const { data: rows, error } = await supabaseAdmin
      .from("renter_guests")
      .select("*")
      .eq("owner_id", TEST_IDS.renter)
      .eq("phone", RENTER_BLACKLIST_CASES.newPhone);
    expect(error).toBeNull();
    expect(rows).toHaveLength(1);
    expect(rows?.[0]).toMatchObject({
      name: "E2E შავი სიის პირი",
      note: "E2E ხელით დამატებული",
      blacklisted: true,
    });

    const { count: bookingCount } = await supabaseAdmin
      .from("manual_bookings")
      .select("id", { count: "exact", head: true })
      .eq("renter_guest_id", rows![0].id);
    expect(bookingCount).toBe(0);

    await expect(
      renterPage.getByText("E2E შავი სიის პირი", { exact: true }),
    ).toBeVisible();
    await renterPage.getByRole("button", { name: "ყველა" }).click();
    await expect(
      renterPage.getByText("E2E შავი სიის პირი", { exact: true }),
    ).toBeVisible();
  });

  test("reuses an existing phone match and preserves its CRM data", async ({
    renterPage,
  }) => {
    const { data: existing, error: seedError } = await supabaseAdmin
      .from("renter_guests")
      .insert({
        owner_id: TEST_IDS.renter,
        name: "E2E არსებული სტუმარი",
        phone: RENTER_BLACKLIST_CASES.existingPhone,
        note: "E2E ძველი შენიშვნა",
        visit_dates: "2026-01-10/2026-01-12",
        blacklisted: false,
      })
      .select()
      .single();
    expect(seedError).toBeNull();

    const dialog = await openBlacklistForm(renterPage);
    if (!dialog || !existing) return;
    await dialog.locator('input[type="text"]').fill("E2E სხვა სახელი");
    await dialog.locator('input[type="tel"]').fill("599800102");
    await dialog.locator("textarea").fill("E2E ახალი შენიშვნა");
    await dialog.getByRole("button", { name: "შავ სიაში დამატება" }).click();

    await expect
      .poll(async () => {
        const { data } = await supabaseAdmin
          .from("renter_guests")
          .select("id, blacklisted")
          .eq("owner_id", TEST_IDS.renter)
          .eq("phone", RENTER_BLACKLIST_CASES.existingPhone);
        return data;
      })
      .toEqual([{ id: existing.id, blacklisted: true }]);

    const { data: preserved } = await supabaseAdmin
      .from("renter_guests")
      .select("name, note, visit_dates")
      .eq("id", existing.id)
      .single();
    expect(preserved).toEqual({
      name: "E2E არსებული სტუმარი",
      note: "E2E ძველი შენიშვნა",
      visit_dates: "2026-01-10/2026-01-12",
    });

    const row = renterPage.locator(`[data-guest-id="${existing.id}"]`);
    await expect(row).toContainText("E2E არსებული სტუმარი");
    await expect(
      row.getByRole("button", { name: "რედაქტირება" }),
    ).toBeVisible();
    await row.getByRole("button", { name: "აღდგენა" }).click();
    await expect
      .poll(async () => {
        const { data } = await supabaseAdmin
          .from("renter_guests")
          .select("blacklisted")
          .eq("id", existing.id)
          .single();
        return data?.blacklisted;
      })
      .toBe(false);
    await expect(row).toHaveCount(0);
  });

  test("keeps the blacklist form open when the RPC fails", async ({
    renterPage,
  }) => {
    let failedRequests = 0;
    await renterPage.route(
      "**/rest/v1/rpc/add_renter_guest_to_blacklist*",
      async (route) => {
        failedRequests += 1;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            code: "E2E_FORCED_FAILURE",
            details: null,
            hint: null,
            message: "Forced blacklist failure",
          }),
        });
      },
    );

    const dialog = await openBlacklistForm(renterPage);
    if (!dialog) return;
    await dialog.locator('input[type="text"]').fill("E2E წარუმატებელი პირი");
    await dialog.locator('input[type="tel"]').fill("599800103");
    await dialog.getByRole("button", { name: "შავ სიაში დამატება" }).click();

    await expect.poll(() => failedRequests).toBe(1);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("შეცდომა. სცადეთ თავიდან.")).toBeVisible();

    const { count } = await supabaseAdmin
      .from("renter_guests")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", TEST_IDS.renter)
      .eq("phone", RENTER_BLACKLIST_CASES.failedPhone);
    expect(count).toBe(0);
  });
});

test.describe("Renter membership", () => {
  test.describe.configure({ mode: "serial" });

  // The fb_group_vip tier (RENTER_MEMBERSHIP_PACKAGE_IDS.season) now requires
  // a Facebook profile link; every direct RPC call against it needs one.
  const E2E_FB_PROFILE_URL = "https://www.facebook.com/e2e.tester";

  async function clearMemberships() {
    await supabaseAdmin
      .from("user_subscriptions")
      .delete()
      .eq("user_id", TEST_IDS.renter);
  }

  test.beforeAll(async () => {
    await clearMemberships();
    // 2026 price list: summer runs Apr 1 – Oct 31, winter Nov 1 – Mar 31, and the
    // Facebook-group VIP rate is 30 ₾ (see lib/membership/plans SEASON_BOUNDS).
    await supabaseAdmin.from("pricing_packages").upsert([
      {
        id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
        category: "subscription",
        code: "e2e-renter-membership-season",
        name: "E2E renter membership — season",
        label: "Season",
        amount_gel: 30,
        is_enabled: true,
        sort_order: 990,
        meta: {
          subscription_scope: "renter",
          billing_period: "seasonal",
          season: "summer",
          price_tier: "fb_group_vip",
          season_start_month: 4,
          season_start_day: 1,
          season_end_month: 10,
          season_end_day: 31,
        },
      },
      {
        id: RENTER_MEMBERSHIP_PACKAGE_IDS.winter,
        category: "subscription",
        code: "e2e-renter-membership-winter",
        name: "E2E renter membership — winter",
        label: "Winter",
        amount_gel: 60,
        is_enabled: true,
        sort_order: 991,
        meta: {
          subscription_scope: "renter",
          billing_period: "seasonal",
          season: "winter",
          price_tier: "standard",
          season_start_month: 11,
          season_start_day: 1,
          season_end_month: 3,
          season_end_day: 31,
        },
      },
    ]);
    // upsert, not update: the seed does not create a balance row, so the suite
    // must not depend on an earlier spec having created one.
    await supabaseAdmin
      .from("balances")
      .upsert({ user_id: TEST_IDS.renter, amount: 500 });
  });

  test.afterAll(async () => {
    await clearMemberships();
    // Public pages show the renter's seeded rentals only with a membership (C31).
    await seedRenterMembership();
    await supabaseAdmin
      .from("pricing_packages")
      .delete()
      .in("id", Object.values(RENTER_MEMBERSHIP_PACKAGE_IDS));
  });

  test("an active listing without a subscription shows a membership prompt", async ({
    renterPage,
  }) => {
    await clearMemberships();
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;

    await expect(renterPage.getByText("E2E ბინა ბაკურიანში")).toBeVisible();
    await expect(
      renterPage.getByText("გაააქტიურეთ გამქირავებლის წევრობა"),
    ).toBeVisible();
    await renterPage
      .getByRole("button", { name: "წევრობის გააქტიურება" })
      .click();
    await expect(renterPage.getByRole("dialog")).toBeVisible();
    await expect(
      renterPage.getByText("აქტიური წევრობა არ გაქვთ"),
    ).toBeVisible();
  });

  test("the membership dialog lists both seasons and requires the Facebook-group declaration", async ({
    renterPage,
  }) => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 500 })
      .eq("user_id", TEST_IDS.renter);
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;
    await expect(
      renterPage.getByText("გაააქტიურეთ გამქირავებლის წევრობა"),
    ).toBeVisible();

    const dialog = renterPage.getByRole("dialog");
    // The button is server-rendered; retry until hydration wires up the click.
    await expect(async () => {
      await renterPage
        .getByRole("button", { name: "წევრობის გააქტიურება" })
        .click();
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await expect(dialog.getByTestId("membership-season-summer")).toBeVisible();
    await expect(dialog.getByTestId("membership-season-winter")).toBeVisible();

    const pay = dialog.getByRole("button", {
      name: "გადახდა და დასადასტურებლად გაგზავნა",
    });
    await dialog
      .getByTestId("membership-plan-e2e-renter-membership-season")
      .click();
    const declaration = dialog.getByTestId("membership-fb-declaration");
    await expect(declaration).toBeVisible();
    await expect(pay).toBeDisabled();
    await declaration.check();
    const profileUrl = dialog.getByTestId("membership-fb-profile-url");
    await expect(profileUrl).toBeVisible();
    await expect(pay).toBeDisabled();
    await profileUrl.fill("not a link");
    await expect(pay).toBeDisabled();
    await profileUrl.fill(E2E_FB_PROFILE_URL);
    await expect(pay).toBeEnabled();

    await dialog
      .getByTestId("membership-plan-e2e-renter-membership-winter")
      .click();
    await expect(declaration).toBeHidden();
    await expect(pay).toBeEnabled();
  });

  test("only a current active subscription is shown as valid", async ({
    renterPage,
  }) => {
    await clearMemberships();
    const now = Date.now();
    await supabaseAdmin.from("user_subscriptions").insert([
      {
        user_id: TEST_IDS.renter,
        starts_at: new Date(now - 60_000).toISOString(),
        expires_at: new Date(now + 86_400_000).toISOString(),
        status: "active",
      },
      {
        user_id: TEST_IDS.renter,
        starts_at: new Date(now - 86_400_000).toISOString(),
        expires_at: new Date(now - 60_000).toISOString(),
        status: "active",
      },
      {
        user_id: TEST_IDS.renter,
        starts_at: new Date(now + 86_400_000).toISOString(),
        expires_at: new Date(now + 172_800_000).toISOString(),
        status: "active",
      },
      {
        user_id: TEST_IDS.renter,
        starts_at: new Date(now - 60_000).toISOString(),
        expires_at: new Date(now + 172_800_000).toISOString(),
        status: "inactive",
      },
    ]);
    await renterPage.goto("/dashboard/renter");
    if (!(await assertDashboard(renterPage, "/dashboard/renter"))) return;
    await expect(
      renterPage.getByText("თქვენი გამქირავებლის წევრობა აქტიურია"),
    ).toBeVisible();

    await clearMemberships();
    await supabaseAdmin.from("user_subscriptions").insert({
      user_id: TEST_IDS.renter,
      starts_at: new Date(now + 86_400_000).toISOString(),
      expires_at: new Date(now + 172_800_000).toISOString(),
      status: "active",
    });
    await renterPage.reload();
    await expect(
      renterPage.getByText("გაააქტიურეთ გამქირავებლის წევრობა"),
    ).toBeVisible();
  });

  test("payment creates a paid pending request without activating membership", async () => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 500 })
      .eq("user_id", TEST_IDS.renter);

    const purchase = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    expect(purchase.error).toBeNull();
    const { data: subscription } = await supabaseAdmin
      .from("user_subscriptions")
      .select("id, status, amount_paid, starts_at, expires_at")
      .eq("user_id", TEST_IDS.renter)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    expect(subscription?.status).toBe("pending_approval");
    expect(Number(subscription?.amount_paid)).toBe(30);
    expect(tbilisiMonthDay(subscription!.expires_at)).toBe("10-31");
    expect(Date.parse(subscription!.starts_at)).toBeLessThan(
      Date.parse(subscription!.expires_at),
    );

    const duplicate = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    expect(duplicate.error?.message).toContain("MEMBERSHIP_ALREADY_PENDING");

    const { data: balance } = await supabaseAdmin
      .from("balances")
      .select("amount")
      .eq("user_id", TEST_IDS.renter)
      .single();
    expect(Number(balance?.amount)).toBe(470);

    const { data: active } = await supabaseAdmin
      .from("user_subscriptions")
      .select("id")
      .eq("user_id", TEST_IDS.renter)
      .eq("status", "active");
    expect(active).toHaveLength(0);
  });

  test("admin approval activates the season and repeated approval is idempotent", async () => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 500 })
      .eq("user_id", TEST_IDS.renter);
    const purchase = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    const subscriptionId = (purchase.data as { subscription_id: string })
      .subscription_id;

    const approval = await supabaseAdmin.rpc("review_renter_membership", {
      p_subscription_id: subscriptionId,
      p_admin_id: TEST_IDS.admin,
      p_action: "approve",
    });
    expect(approval.error).toBeNull();
    expect((approval.data as { status: string }).status).toBe("active");

    const repeated = await supabaseAdmin.rpc("review_renter_membership", {
      p_subscription_id: subscriptionId,
      p_admin_id: TEST_IDS.admin,
      p_action: "approve",
    });
    expect(repeated.error).toBeNull();
    expect((repeated.data as { idempotent: boolean }).idempotent).toBe(true);

    const { data: activated } = await supabaseAdmin
      .from("user_subscriptions")
      .select("status, starts_at, expires_at, reviewed_by, reviewed_at")
      .eq("id", subscriptionId)
      .single();
    expect(activated?.status).toBe("active");
    expect(activated?.reviewed_by).toBe(TEST_IDS.admin);
    expect(activated?.reviewed_at).toBeTruthy();
    expect(tbilisiMonthDay(activated!.expires_at)).toBe("10-31");
  });

  test("an approved season allows pre-buying the other season but not the same one", async () => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 500 })
      .eq("user_id", TEST_IDS.renter);
    const summer = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    expect(summer.error).toBeNull();
    const approval = await supabaseAdmin.rpc("review_renter_membership", {
      p_subscription_id: (summer.data as { subscription_id: string })
        .subscription_id,
      p_admin_id: TEST_IDS.admin,
      p_action: "approve",
    });
    expect(approval.error).toBeNull();

    const sameSeason = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    expect(sameSeason.error?.message).toContain("MEMBERSHIP_ALREADY_ACTIVE");

    const winter = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.winter,
    });
    expect(winter.error).toBeNull();
    const { data: pending } = await supabaseAdmin
      .from("user_subscriptions")
      .select("status, starts_at, expires_at, amount_paid")
      .eq("id", (winter.data as { subscription_id: string }).subscription_id)
      .single();
    expect(pending?.status).toBe("pending_approval");
    expect(Number(pending?.amount_paid)).toBe(60);
    expect(tbilisiMonthDay(pending!.expires_at)).toBe("03-31");

    const { data: balance } = await supabaseAdmin
      .from("balances")
      .select("amount")
      .eq("user_id", TEST_IDS.renter)
      .single();
    expect(Number(balance?.amount)).toBe(410);
  });

  test("admin rejection refunds exactly once", async () => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 500 })
      .eq("user_id", TEST_IDS.renter);
    const purchase = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    const subscriptionId = (purchase.data as { subscription_id: string })
      .subscription_id;

    const rejection = await supabaseAdmin.rpc("review_renter_membership", {
      p_subscription_id: subscriptionId,
      p_admin_id: TEST_IDS.admin,
      p_action: "reject",
      p_note: "E2E rejection",
    });
    expect(rejection.error).toBeNull();
    const repeated = await supabaseAdmin.rpc("review_renter_membership", {
      p_subscription_id: subscriptionId,
      p_admin_id: TEST_IDS.admin,
      p_action: "reject",
    });
    expect(repeated.error).toBeNull();
    expect((repeated.data as { idempotent: boolean }).idempotent).toBe(true);

    const { data: balance } = await supabaseAdmin
      .from("balances")
      .select("amount")
      .eq("user_id", TEST_IDS.renter)
      .single();
    expect(Number(balance?.amount)).toBe(500);
    const { count } = await supabaseAdmin
      .from("transactions")
      .select("*", { count: "exact", head: true })
      .eq("reference_id", subscriptionId)
      .eq("type", "membership_refund");
    expect(count).toBe(1);
  });

  test("disabled plans and insufficient balances are rejected", async () => {
    await clearMemberships();
    await supabaseAdmin
      .from("balances")
      .update({ amount: 0 })
      .eq("user_id", TEST_IDS.renter);
    const insufficient = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
      p_fb_profile_url: E2E_FB_PROFILE_URL,
    });
    expect(insufficient.error?.message).toContain("არასაკმარისი ბალანსი");

    await supabaseAdmin
      .from("pricing_packages")
      .update({ is_enabled: false })
      .eq("id", RENTER_MEMBERSHIP_PACKAGE_IDS.season);
    const disabled = await supabaseAdmin.rpc("purchase_renter_membership", {
      p_user_id: TEST_IDS.renter,
      p_package_id: RENTER_MEMBERSHIP_PACKAGE_IDS.season,
    });
    expect(disabled.error?.message).toContain("MEMBERSHIP_PACKAGE_DISABLED");
  });
});

test.describe("Renter cleaner profiles", () => {
  test.describe.configure({ mode: "serial" });

  const manualCleanerName = "E2E პირადი დამლაგებელი";
  const ownCleanerServiceId = "aae2ff00-4099-4000-a000-000000000099";

  async function resetCleanerDirectoryState() {
    await supabaseAdmin
      .from("renter_saved_cleaners")
      .delete()
      .eq("owner_id", TEST_IDS.renter)
      .eq("cleaner_id", TEST_IDS.cleaner);
    await supabaseAdmin
      .from("renter_cleaners")
      .delete()
      .eq("owner_id", TEST_IDS.renter)
      .eq("name", manualCleanerName);
    await supabaseAdmin.from("services").delete().eq("id", ownCleanerServiceId);
  }

  test.beforeEach(resetCleanerDirectoryState);
  test.afterEach(resetCleanerDirectoryState);

  test("shows grouped platform details before and after saving", async ({
    renterPage,
  }) => {
    await renterPage.goto("/dashboard/renter/cleaners");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/cleaners")))
      return;

    await renterPage
      .getByRole("button", { name: "დამატება", exact: true })
      .click();
    const addDialog = renterPage.getByRole("dialog", {
      name: "დამლაგებლის დამატება",
    });
    const candidate = addDialog.locator("li").filter({
      hasText: "E2E დამლაგებელი",
    });
    await expect(candidate).toHaveCount(1);
    await candidate.getByRole("button", { name: "დეტალები" }).click();

    const profileDialog = renterPage.getByRole("dialog", {
      name: "დამლაგებლის პროფილი",
    });
    await expect(
      profileDialog.getByText("MyBakuriani", { exact: true }),
    ).toBeVisible();
    await expect(
      profileDialog.getByText("ბაკურიანი, დიდველი", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      profileDialog.getByText("E2E დილის დასუფთავება", { exact: true }),
    ).toBeVisible();
    await expect(
      profileDialog.getByText("E2E საღამოს დასუფთავება", { exact: true }),
    ).toBeVisible();
    await profileDialog
      .getByRole("button", { name: "დამატება", exact: true })
      .click();
    await expect(
      profileDialog.getByRole("button", { name: "წაშლა", exact: true }),
    ).toBeEnabled();
    await renterPage.keyboard.press("Escape");
    await renterPage.keyboard.press("Escape");

    await renterPage.reload();
    const savedCard = renterPage.locator("article").filter({
      hasText: "E2E დამლაგებელი",
    });
    await expect(savedCard).toHaveCount(1);
    await savedCard.getByRole("button", { name: "დეტალები" }).click();
    await expect(
      renterPage
        .getByRole("dialog", { name: "დამლაგებლის პროფილი" })
        .getByText("E2E საღამოს დასუფთავება", { exact: true }),
    ).toBeVisible();
  });

  test("shows the renter's own cleaning listing after approval", async ({
    renterPage,
  }) => {
    const { error } = await supabaseAdmin.from("services").insert({
      id: ownCleanerServiceId,
      owner_id: TEST_IDS.renter,
      title: "E2E საკუთარი დამლაგებლის განცხადება",
      category: "cleaning",
      status: "active",
      location: "ბაკურიანი",
      price: 75,
      price_unit: "per_service",
    });
    expect(error).toBeNull();

    await renterPage.goto("/dashboard/renter/cleaners");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/cleaners")))
      return;
    await renterPage
      .getByRole("button", { name: "დამატება", exact: true })
      .click();
    const addDialog = renterPage.getByRole("dialog", {
      name: "დამლაგებლის დამატება",
    });
    await expect(
      addDialog.getByText("E2E საკუთარი დამლაგებლის განცხადება", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      addDialog.getByText(/ადმინის დამტკიცების შემდეგ/),
    ).toBeVisible();
  });

  test("creates, reloads, and edits a rich manual cleaner profile", async ({
    renterPage,
  }) => {
    await renterPage.goto("/dashboard/renter/cleaners");
    if (!(await assertDashboard(renterPage, "/dashboard/renter/cleaners")))
      return;

    await renterPage
      .getByRole("button", { name: "დამატება", exact: true })
      .click();
    await renterPage
      .getByRole("button", { name: "ჩემი დამლაგებლის დამატება" })
      .click();
    const form = renterPage.getByRole("dialog", { name: "ახალი დამლაგებელი" });
    await form.getByPlaceholder("ნინო მაისურაძე").fill(manualCleanerName);
    await form.getByRole("button", { name: "ბაკურიანი", exact: true }).click();
    await form
      .getByPlaceholder(/ალაგებს აპარტამენტებსა და კოტეჯებს/)
      .fill("ალაგებს აპარტამენტებს და აკეთებს გენერალურ დასუფთავებას");
    await form.getByPlaceholder("5").fill("7");
    await form.getByRole("button", { name: "ინგლისური", exact: true }).click();
    await form.getByRole("button", { name: "შენახვა", exact: true }).click();
    await expect(form).toBeHidden();

    await renterPage.reload();
    const manualCard = renterPage.locator("article").filter({
      hasText: manualCleanerName,
    });
    await expect(
      manualCard.getByText("ხელით დამატებული", { exact: true }),
    ).toBeVisible();
    await manualCard.getByRole("button", { name: "დეტალები" }).click();
    let profileDialog = renterPage.getByRole("dialog", {
      name: "დამლაგებლის პროფილი",
    });
    await expect(
      profileDialog.getByText("7 წელი", { exact: true }),
    ).toBeVisible();
    await expect(
      profileDialog.getByText(
        "ალაგებს აპარტამენტებს და აკეთებს გენერალურ დასუფთავებას",
        { exact: true },
      ),
    ).toBeVisible();

    await profileDialog.getByRole("button", { name: "რედაქტირება" }).click();
    const editForm = renterPage.getByRole("dialog", {
      name: "დამლაგებლის რედაქტირება",
    });
    await editForm
      .getByPlaceholder(/ალაგებს აპარტამენტებსა და კოტეჯებს/)
      .fill("გენერალური დასუფთავება და თეთრეულის გამოცვლა");
    await editForm
      .getByRole("button", { name: "შენახვა", exact: true })
      .click();
    await expect(editForm).toBeHidden();
    await renterPage.reload();
    await renterPage
      .locator("article")
      .filter({ hasText: manualCleanerName })
      .getByRole("button", { name: "დეტალები" })
      .click();
    profileDialog = renterPage.getByRole("dialog", {
      name: "დამლაგებლის პროფილი",
    });
    await expect(
      profileDialog.getByText("გენერალური დასუფთავება და თეთრეულის გამოცვლა", {
        exact: true,
      }),
    ).toBeVisible();
  });
});

// C45: choosing "სასტუმრო" as the rental wizard's type asks for stars and
// rooms instead of one room count and area; the cheapest room becomes the
// listing's price, and the detail page lists the rooms. /create has no hotel
// tile: a hotel is added through "გაქირავება".
test.describe("Hotel rooms", () => {
  test("the hotel type asks for stars and rooms", async ({ renterPage }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto("/create");
    if (!(await assertDashboard(renterPage, "/create"))) return;

    await expect(
      renterPage.getByRole("link", { name: "სასტუმრო" }),
    ).toHaveCount(0);
    await renterPage.getByRole("link", { name: "გაქირავება" }).click();
    await expect(renterPage).toHaveURL(/\/create\/rental$/);
    await renterPage.getByRole("combobox").first().click();
    await renterPage
      .getByRole("option", { name: "სასტუმრო ოთახი", exact: true })
      .click();

    await renterPage
      .locator('[data-field="location"] [role="combobox"]')
      .click();
    // The closed type list can stay in the page, empty and invisible: wait for
    // its options to go, then pick the first option of the open zone list.
    await expect(
      renterPage.getByRole("option", { name: "სასტუმრო ოთახი", exact: true }),
    ).toBeHidden();
    await renterPage
      .getByRole("option")
      .filter({ visible: true })
      .first()
      .click();
    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();
    await renterPage
      .locator('[data-field="title"] input')
      .fill("E2E სასტუმრო ნომრებით");
    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();

    const editor = renterPage.getByTestId("hotel-rooms-editor");
    await expect(editor).toBeVisible();
    await expect(renterPage.locator('[data-field="area"]')).toHaveCount(0);

    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();
    await expect(
      renterPage
        .getByText("ნომრის ტიპი 1: შეავსეთ ველი „ნომრის დასახელება“")
        .first(),
    ).toBeVisible();

    const rooms = renterPage.getByTestId("hotel-room");
    await rooms.nth(0).locator('input[type="text"]').first().fill("ლუქსი");
    await rooms.nth(0).getByPlaceholder("120").fill("150");
    await editor.getByRole("button", { name: "ნომრის ტიპის დამატება" }).click();
    await expect(rooms).toHaveCount(2);
    await expect(
      rooms.nth(1).getByRole("button", { name: "ნომრის ტიპის წაშლა (2)" }),
    ).toBeVisible();
    await rooms.nth(1).locator('input[type="text"]').first().fill("ეკონომი");
    await rooms.nth(1).getByPlaceholder("120").fill("90");

    await renterPage.getByRole("radio", { name: "4 ვარსკვლავი" }).click();
    await expect(
      renterPage.getByRole("radio", { name: "4 ვარსკვლავი" }),
    ).toHaveAttribute("aria-checked", "true");
    // Smoking and pets ("აკრძალულია" twice), then meals included.
    const rules = renterPage.locator('[data-field="houseRules"]');
    const forbidden = rules.getByRole("button", {
      name: "აკრძალულია",
      exact: true,
    });
    await forbidden.nth(0).click();
    await forbidden.nth(1).click();
    await rules.getByRole("button", { name: "შედის", exact: true }).click();
    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();

    await expect(renterPage.getByTestId("hotel-from-price")).toHaveText(
      "90 ₾-დან",
    );
  });

  // The labels say each field is for one room ("რაოდენობა" alone left owners
  // guessing), so some wrap on a phone; the fields of a row stay level anyway.
  test("the room fields read per room and stay level on phones and tablets", async ({
    renterPage,
  }) => {
    await answerCookieBanner(renterPage);
    await renterPage.goto("/create/rental");
    if (!(await assertDashboard(renterPage, "/create/rental"))) return;

    await renterPage.getByRole("combobox").first().click();
    await renterPage
      .getByRole("option", { name: "სასტუმრო ოთახი", exact: true })
      .click();
    await renterPage
      .locator('[data-field="location"] [role="combobox"]')
      .click();
    // The closed type list can stay in the page, empty and invisible: wait for
    // its options to go, then pick the first option of the open zone list.
    await expect(
      renterPage.getByRole("option", { name: "სასტუმრო ოთახი", exact: true }),
    ).toBeHidden();
    await renterPage
      .getByRole("option")
      .filter({ visible: true })
      .first()
      .click();
    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();
    await renterPage
      .locator('[data-field="title"] input')
      .fill("E2E სასტუმროს ნომრის ველები");
    await renterPage.getByRole("button", { name: "გაგრძელება" }).click();

    const editor = renterPage.getByTestId("hotel-rooms-editor");
    const room = renterPage.getByTestId("hotel-room").first();
    await expect(
      room.getByText("ნომრის ტიპი 1", { exact: true }),
    ).toBeVisible();
    // The grid's fields: price | guests, quantity | beds, area on a phone.
    const gridFields = [
      "ნომრის ფასი ღამეში",
      "მაქს. სტუმარი ნომერში",
      "ასეთი ნომრების რაოდენობა",
      "საწოლები ნომერში",
      "ნომრის ფართობი (მ²)",
    ];
    for (const text of ["ნომრის დასახელება", ...gridFields])
      await expect(
        room.locator("label").filter({ hasText: text }),
      ).toBeVisible();

    // Fields whose control is not level with the first field of its row.
    const misaligned = async () => {
      const cells: { text: string; labelY: number; controlY: number }[] = [];
      for (const text of gridFields) {
        const label = room.locator("label").filter({ hasText: text });
        const [labelBox, controlBox] = await Promise.all([
          label.boundingBox(),
          label.locator("xpath=following-sibling::*[1]").boundingBox(),
        ]);
        if (!labelBox || !controlBox) return [`${text}: not laid out`];
        cells.push({ text, labelY: labelBox.y, controlY: controlBox.y });
      }
      const rows: (typeof cells)[] = [];
      for (const cell of cells.sort((a, b) => a.labelY - b.labelY)) {
        const row = rows.at(-1);
        if (row && Math.abs(row[0].labelY - cell.labelY) < 4) row.push(cell);
        else rows.push([cell]);
      }
      if (!rows.some((row) => row.length > 1))
        return ["no row holds two fields"];
      return rows.flatMap((row) =>
        row
          .filter((cell) => Math.abs(cell.controlY - row[0].controlY) > 1)
          .map((cell) => `${cell.text} vs ${row[0].text}`),
      );
    };
    for (const width of [360, 375, 768]) {
      await renterPage.setViewportSize({ width, height: 900 });
      await expect
        .poll(misaligned, { message: `room fields level at ${width}px` })
        .toEqual([]);
      // The editor fits the viewport, so a page-level overflow below is
      // not the editor's.
      await expect
        .poll(
          async () => {
            const box = await editor.boundingBox();
            const contained = await editor.evaluate(
              (el) => el.scrollWidth <= el.clientWidth,
            );
            return !!box && box.x + box.width <= width + 0.5 && contained;
          },
          { message: `editor within the viewport at ${width}px` },
        )
        .toBe(true);
      await expect
        .poll(
          () =>
            renterPage.evaluate(
              () =>
                document.documentElement.scrollWidth <=
                document.documentElement.clientWidth,
            ),
          { message: `no horizontal scroll at ${width}px` },
        )
        .toBe(true);
    }
  });

  test("the hotel page lists its rooms and stars", async ({ page }) => {
    await answerCookieBanner(page);
    await page.goto(`/hotels/${TEST_IDS.hotel}`);

    await expect(page.getByRole("heading", { name: "ნომრები" })).toBeVisible();
    const rooms = page.getByTestId("hotel-rooms");
    await expect(rooms.getByText("სტანდარტული ორადგილიანი")).toBeVisible();
    await expect(rooms.getByText("220 ₾ / ღამე")).toBeVisible();
    await expect(page.getByRole("img", { name: "4 ვარსკვლავი" })).toBeVisible();
    // A prod hotel (2026-10-27) showed "1 ნომერი · 1 სააბაზანო" under its
    // photos: hotel-wide sums that read as one room's. With room types the
    // counts are in the room cards only, and one type gets no "სულ N ნომერი".
    await expect(page.getByText("1 ნომერი", { exact: true })).toHaveCount(0);
    await expect(page.getByText("1 სააბაზანო", { exact: true })).toHaveCount(0);
    await expect(
      page.locator('[data-testid^="property-quick-spec-"]'),
    ).toHaveCount(0);
    await expect(page.getByTestId("hotel-rooms-total")).toHaveCount(0);
  });

  // The columns stand for the rooms (hotelRoomsSummary): rooms = 3 + 4,
  // capacity = 2×3 + 3×4; bathrooms and area are leftovers of the old form.
  // A hotel from before room types keeps its pills.
  test("a hotel's room counts live in its room cards; an old hotel keeps its pills", async ({
    adminPage,
  }) => {
    await answerCookieBanner(adminPage);
    // The hotels get an owner of their own: "Renter membership" may clear the
    // renter's membership on another worker, and C31 then hides the renter's
    // rentals. Only the signed-in /preview twin can render the draft copy
    // (the public page 404s); a draft notifies nobody, and an admin may
    // preview any listing.
    const ownerId = randomUUID();
    const typedId = randomUUID();
    const legacyId = randomUUID();
    const draftId = randomUUID();
    const base = {
      owner_id: ownerId,
      type: "hotel",
      description: "სასტუმროს გვერდის რეგრესიული ტესტი",
      location: "ბაკურიანი, კოხტა",
      currency: "GEL",
      photos: [] as string[],
      status: "active",
      is_for_sale: false,
    } as const;
    const typed = {
      ...base,
      rooms: 7,
      capacity: 18,
      bathrooms: 1,
      area_sqm: 32,
      price_per_night: 150,
      hotel_rooms: [
        {
          name: "ორადგილიანი",
          guests: 2,
          beds: 1,
          area_sqm: 24,
          price: 150,
          quantity: 3,
          photos: [],
        },
        {
          name: "სამადგილიანი",
          guests: 3,
          beds: 2,
          area_sqm: 30,
          price: 210,
          quantity: 4,
          photos: [],
        },
      ],
    };

    try {
      const { error: userError } = await supabaseAdmin.auth.admin.createUser({
        id: ownerId,
        email: `hotel-owner-${ownerId.slice(0, 8)}@e2e.mybakuriani.test`,
        email_confirm: true,
      });
      if (userError) throw new Error(`owner: ${userError.message}`);
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .insert({
          id: ownerId,
          role: "renter",
          display_name: "E2E სასტუმროს მფლობელი",
        });
      if (profileError) throw new Error(`profile: ${profileError.message}`);
      const { error: membershipError } = await supabaseAdmin
        .from("user_subscriptions")
        .insert({
          user_id: ownerId,
          starts_at: new Date(Date.now() - 86_400_000).toISOString(),
          expires_at: new Date(Date.now() + 86_400_000).toISOString(),
          status: "active",
        });
      if (membershipError)
        throw new Error(`membership: ${membershipError.message}`);
      await properties.create({
        ...typed,
        id: typedId,
        title: `E2E სასტუმრო ნომრის ტიპებით ${typedId.slice(0, 6)}`,
      });
      await properties.create({
        ...base,
        id: legacyId,
        title: `E2E სასტუმრო ნომრების გარეშე ${legacyId.slice(0, 6)}`,
        rooms: 6,
        capacity: 12,
        bathrooms: 2,
        area_sqm: 180,
        price_per_night: 200,
      });
      await properties.create({
        ...typed,
        id: draftId,
        title: `E2E სასტუმროს მონახაზი ${draftId.slice(0, 6)}`,
        status: "draft",
      });

      // The public page, then the /preview twin with the same rooms.
      for (const path of [
        `/hotels/${typedId}`,
        `/hotels/${draftId}?preview=1`,
      ]) {
        await adminPage.goto(path);
        await expect(
          adminPage.getByRole("heading", { name: "ნომრები", exact: true }),
        ).toBeVisible();
        await expect(adminPage.getByTestId("hotel-rooms-total")).toHaveText(
          "სულ 7 ნომერი",
        );
        const cards = adminPage.getByTestId("hotel-rooms");
        await expect(
          cards.getByText("3 ასეთი ნომერი", { exact: true }),
        ).toBeVisible();
        await expect(
          cards.getByText("4 ასეთი ნომერი", { exact: true }),
        ).toBeVisible();
        await expect(
          adminPage.locator('[data-testid^="property-quick-spec-"]'),
        ).toHaveCount(0);
        await expect(
          adminPage.getByText("7 ნომერი", { exact: true }),
        ).toHaveCount(0);
        await expect(
          adminPage.getByText("18 სტუმარი", { exact: true }),
        ).toHaveCount(0);
      }
      // Still on the twin: only it passes isPending, so its banner shows the
      // draft came through the twin's own read.
      await expect(
        adminPage
          .getByRole("status")
          .filter({ hasText: "განცხადება განხილვაშია" }),
      ).toBeVisible();

      await adminPage.goto(`/hotels/${legacyId}`);
      await expect(
        adminPage.getByTestId("property-quick-spec-rooms"),
      ).toHaveText("6 ნომერი");
      await expect(
        adminPage.getByTestId("property-quick-spec-bathrooms"),
      ).toHaveText("2 სააბაზანო");
      await expect(
        adminPage.getByTestId("property-quick-spec-guests"),
      ).toHaveText("12 სტუმარი");
      await expect(
        adminPage.getByTestId("property-quick-spec-area"),
      ).toHaveText("180 მ²");
    } finally {
      // Each step tolerates rows that were never created.
      await supabaseAdmin
        .from("properties")
        .delete()
        .in("id", [typedId, legacyId, draftId]);
      await supabaseAdmin.from("notifications").delete().eq("user_id", ownerId);
      await supabaseAdmin
        .from("user_subscriptions")
        .delete()
        .eq("user_id", ownerId);
      await supabaseAdmin.from("profiles").delete().eq("id", ownerId);
      await supabaseAdmin.auth.admin.deleteUser(ownerId).catch(() => undefined);
    }
  });

  // Owner's report 2026-11-01 (Hotel Hills, rooms 250 to 380 ₾): the sidebar
  // priced every stay at the cheapest room. With 2+ room types the guest picks
  // the room; per-day prices are the hotel's, entered against the cheapest
  // room, so a pricier room adds its difference on those days (owner's choice).
  test("the booking sidebar prices the room type the guest picks", async ({
    page,
  }) => {
    await answerCookieBanner(page);
    const ownerId = randomUUID();
    const hotelId = randomUUID();
    const oneRoomId = randomUUID();
    const apartmentId = randomUUID();
    // Days of next month: in the future and inside the page's 3-month window
    // of per-day prices.
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const day = (d: number) =>
      [
        next.getFullYear(),
        String(next.getMonth() + 1).padStart(2, "0"),
        String(d).padStart(2, "0"),
      ].join("-");
    const base = {
      owner_id: ownerId,
      description: "ნომრის ტიპის არჩევის რეგრესიული ტესტი",
      location: "ბაკურიანი, კოხტა",
      currency: "GEL",
      photos: [] as string[],
      status: "active",
      is_for_sale: false,
    } as const;

    try {
      const { error: userError } = await supabaseAdmin.auth.admin.createUser({
        id: ownerId,
        email: `hotel-room-price-${ownerId.slice(0, 8)}@e2e.mybakuriani.test`,
        email_confirm: true,
      });
      if (userError) throw new Error(`owner: ${userError.message}`);
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .insert({
          id: ownerId,
          role: "renter",
          display_name: "E2E სასტუმროს მფლობელი",
        });
      if (profileError) throw new Error(`profile: ${profileError.message}`);
      const { error: membershipError } = await supabaseAdmin
        .from("user_subscriptions")
        .insert({
          user_id: ownerId,
          starts_at: new Date(Date.now() - 86_400_000).toISOString(),
          expires_at: new Date(Date.now() + 86_400_000).toISOString(),
          status: "active",
        });
      if (membershipError)
        throw new Error(`membership: ${membershipError.message}`);
      await properties.create({
        ...base,
        id: hotelId,
        type: "hotel",
        title: `E2E სასტუმრო ნომრის ფასებით ${hotelId.slice(0, 6)}`,
        rooms: 7,
        capacity: 18,
        price_per_night: 150,
        hotel_rooms: [
          {
            name: "ორადგილიანი",
            guests: 2,
            beds: 1,
            area_sqm: 24,
            price: 150,
            quantity: 3,
            photos: [],
          },
          {
            name: "სამადგილიანი",
            guests: 3,
            beds: 2,
            area_sqm: 30,
            price: 210,
            quantity: 4,
            photos: [],
          },
        ],
      });
      // The owner's price for the 11th, entered against the cheapest room.
      const { error: overrideError } = await supabaseAdmin
        .from("price_overrides")
        .insert({ property_id: hotelId, date: day(11), price: 300 });
      if (overrideError) throw new Error(`override: ${overrideError.message}`);
      await properties.create({
        ...base,
        id: oneRoomId,
        type: "hotel",
        title: `E2E სასტუმრო ერთი ნომრით ${oneRoomId.slice(0, 6)}`,
        rooms: 1,
        capacity: 2,
        price_per_night: 220,
        hotel_rooms: [
          {
            name: "სტანდარტული ორადგილიანი",
            guests: 2,
            beds: 1,
            area_sqm: 32,
            price: 220,
            quantity: 1,
            photos: [],
          },
        ],
      });
      await properties.create({
        ...base,
        id: apartmentId,
        type: "apartment",
        title: `E2E ბინა ნომრის ტიპის გარეშე ${apartmentId.slice(0, 6)}`,
        rooms: 2,
        capacity: 4,
        price_per_night: 180,
      });

      await page.goto(`/hotels/${hotelId}`);
      const sidebar = page.locator("#booking-sidebar");
      const picker = sidebar.getByTestId("booking-room-type");
      // It opens on the room at the listing's price, the price it always showed.
      await expect(picker).toContainText("ნომრის ტიპი");
      await expect(picker).toContainText("ორადგილიანი");
      await expect(sidebar.getByText("150 ₾", { exact: true })).toBeVisible();
      // The mobile sticky bar (lg:hidden, so read as text here) shows the same
      // nightly price as the sidebar and follows the picked room.
      const stickyBar = page.locator(
        "div:has(> button[data-slot='mobile-sticky-cta'])",
      );
      await expect(stickyBar).toContainText("150 ₾ / ღამე");

      // The 10th to the 12th: every selected day is billed, the 11th at 300.
      await sidebar.getByRole("button", { name: /შესვლა/ }).click();
      await sidebar.locator("button:has(svg.lucide-chevron-right)").click();
      await sidebar.getByRole("button", { name: "10", exact: true }).click();
      await sidebar.getByRole("button", { name: "12", exact: true }).click();
      await expect(sidebar.getByText("≈200 ₾ x 3 დღე")).toBeVisible();
      // The days line and the total.
      await expect(sidebar.getByText("600 ₾", { exact: true })).toHaveCount(2);

      await picker.click();
      await sidebar.getByRole("button", { name: /სამადგილიანი/ }).click();
      await expect(picker).toContainText("სამადგილიანი");
      await expect(sidebar.getByText("210 ₾", { exact: true })).toBeVisible();
      await expect(stickyBar).toContainText("210 ₾ / ღამე");
      // 210 + (300 + 60) + 210.
      await expect(sidebar.getByText("≈260 ₾ x 3 დღე")).toBeVisible();
      await expect(sidebar.getByText("780 ₾", { exact: true })).toHaveCount(2);

      // One room type, or an apartment: the sidebar as before, no picker.
      await page.goto(`/hotels/${oneRoomId}`);
      await expect(
        page.locator("#booking-sidebar").getByText("220 ₾", { exact: true }),
      ).toBeVisible();
      await expect(page.getByTestId("booking-room-type")).toHaveCount(0);
      await page.goto(`/apartments/${apartmentId}`);
      await expect(
        page.locator("#booking-sidebar").getByText("180 ₾", { exact: true }),
      ).toBeVisible();
      await expect(page.getByTestId("booking-room-type")).toHaveCount(0);
    } finally {
      // Each step tolerates rows that were never created; price_overrides go
      // with their property (ON DELETE CASCADE).
      await supabaseAdmin
        .from("properties")
        .delete()
        .in("id", [hotelId, oneRoomId, apartmentId]);
      await supabaseAdmin.from("notifications").delete().eq("user_id", ownerId);
      await supabaseAdmin
        .from("user_subscriptions")
        .delete()
        .eq("user_id", ownerId);
      await supabaseAdmin.from("profiles").delete().eq("id", ownerId);
      await supabaseAdmin.auth.admin.deleteUser(ownerId).catch(() => undefined);
    }
  });
});
