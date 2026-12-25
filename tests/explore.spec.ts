import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL || "http://localhost:3000",
});
test("responsive worker cards, sorting, filters and map focus", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(10000);
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const snap = async (name: string) =>
    page.screenshot({ path: ".local-tools/" + name + ".png" });
  await expect(page.locator(".pin").first()).toBeVisible({ timeout: 20000 });
  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.waitForTimeout(350);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBe(width);
    await snap("browse" + width);
    if (width === 390) {
      await page
        .getByRole("button", { name: /workers near/ })
        .first()
        .click();
      await expect(page.locator(".mapSheet .row").nth(1)).toBeVisible();
      await button("Close map details").click();
      await button("Recenter map").click();
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  }
  await button("List").click();
  await page
    .getByLabel("Sort professionals")
    .selectOption({ label: "Lowest rate" });
  await expect(page.locator(".proCard").first()).toContainText("Halima Musa");
  await snap("gridView");
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Filters").click();
  await page.getByLabel("Max hourly rate").selectOption("2000");
  await expect(page.locator(".proCard")).toHaveCount(1);
  await snap("budget");
  await button("Reset filters").click();
  await button("Filters").click();
  await button("Map").click();
  await button("Locate Amaka Obi").click();
  await expect(page.locator(".mapSheet")).toContainText("Amaka Obi");
  await page.waitForTimeout(650);
  await snap("focusPin");
  await button("Close map details").click();
  await button("Expand map").click();
  await expect(page.locator(".catalogue")).toBeHidden();
  await button("Recenter map").click();
  await button("Collapse map").click();
  await page.getByLabel("Search services").fill("not a match");
  await button("Clear search and filters").click();
  await expect(page.locator(".proCard")).toHaveCount(10);
});
