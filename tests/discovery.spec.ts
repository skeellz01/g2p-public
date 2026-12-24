import { test, expect } from "@playwright/test";
test.use({
  baseURL: process.env.G2P_PREVIEW_URL ?? "http://localhost:3000",
  launchOptions: { channel: "chrome" },
  viewport: { width: 1440, height: 950 },
  permissions: ["geolocation"],
  geolocation: { latitude: 6.447, longitude: 3.472 },
});
test("map discovery and contextual updates", async ({ page }) => {
  test.setTimeout(65000);
  await page.goto("/");
  const snap = async (name: string) =>
    page.screenshot({ path: ".local-tools/" + name + ".png" });
  await expect(page.locator(".pin").first()).toBeVisible({ timeout: 20000 });
  await page
    .locator(".leaflet-tile-loaded")
    .first()
    .waitFor({ timeout: 6500 })
    .catch(() => {});
  console.log(
    "Loaded street tiles",
    await page.locator(".leaflet-tile-loaded").count(),
  );
  await page.waitForTimeout(1300);
  await snap("explore");
  await page.getByLabel("Notifications", { exact: true }).click();
  const menu = page.getByRole("region", { name: "Notifications" });
  await expect(menu).toContainText("Cleaning completed");
  await expect(menu).not.toContainText(/T\d\d:/);
  await expect(menu.locator(".update")).toHaveCount(1);
  await snap("dropdown");
  await menu.getByText("Cleaning completed").click();
  await expect(page.locator("article.job")).toBeFocused();
  await page.getByText("Booking timeline").click();
  await expect(page.locator("details")).not.toContainText(/T\d\d:/);
  await page.getByRole("button", { name: "Explore" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.locator(".here")).toHaveText("You");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.waitForTimeout(850);
  await snap("phone");
  await page.getByRole("button", { name: "Plumbing", exact: true }).click();
  await page.getByRole("button", { name: "Show Tunde Bello on map" }).click();
  await expect(page.locator(".mapSheet")).toContainText("₦5,000");
  await expect(page.locator(".mapSheet .row").first()).toHaveCSS(
    "display",
    "flex",
  );
  await expect(page.locator(".mapSheet .primary").first()).toBeInViewport({
    ratio: 1,
  });
  await snap("drawer");
  await page.getByRole("button", { name: "Book", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Tunde Bello");
});
