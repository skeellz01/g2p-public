import { test, expect, type Page } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL || "http://localhost:3000",
});
test.setTimeout(65000);
async function hold(page: Page, action: string) {
  let resume!: () => void;
  const gate = new Promise<void>((r) => (resume = r));
  await page.route("**/api", async (route) => {
    if (route.request().postDataJSON().action !== action)
      return route.fallback();
    await gate;
    await route.continue();
  });
  return resume;
}
test("startup, role changes and thread waits preserve layout", async ({
  page,
}) => {
  const read = await hold(page, "Read");
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".ghostDemo:visible")).toBeVisible();
  for (const width of [1360, 390, 320]) {
    await page.setViewportSize({ width, height: 855 });
    await page.screenshot({ path: ".local-tools/bones" + width + ".png" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".bone")
      .first()
      .evaluate((el) => getComputedStyle(el, "::after").display),
  ).toBe("none");
  await page.setViewportSize({ width: 390, height: 844 });
  read();
  await expect(page.getByLabel("Demo role")).toBeVisible({ timeout: 15000 });
  const role = await hold(page, "Read");
  await page.getByLabel("Demo role").selectOption("pro0");
  await expect(page.locator(".skeletonGroup .gigFeed")).toBeVisible();
  await page.screenshot({ path: ".local-tools/gigwait.png" });
  role();
  const thread = await hold(page, "Thread");
  await page.getByRole("button", { name: /Message Ife/ }).click();
  await expect(page.locator(".ghostBubbles")).toBeVisible();
  await expect(page.getByPlaceholder("Write a message…")).toBeVisible();
  await page.screenshot({ path: ".local-tools/threadwait.png" });
  thread();
  await expect(page.locator(".hello")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".ghostBubbles")).toHaveCount(0);
  const offline = await hold(page, "Offline");
  await page.getByRole("button", { name: "Work", exact: true }).click();
  const btn = page.getByRole("button", { name: /Go offline/ });
  await expect(btn).toBeVisible();
  const resumeRefresh = await hold(page, "Read");
  const refreshing = page.waitForRequest(
    (req) => req.url().endsWith("/api") && req.postDataJSON().action === "Read",
  );
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await refreshing;
  await btn.click();
  await expect(btn).toHaveAttribute("aria-busy", "true");
  await expect(page.getByText("Earnings overview")).toBeVisible();
  resumeRefresh();
  offline();
  await expect(
    page.getByRole("button", { name: "Go online for 4 hours" }),
  ).toBeVisible({ timeout: 15000 });
});
test("failed first read has a working retry", async ({ page }) => {
  await page.route(
    "**/api",
    (r) => r.fulfill({ status: 503, json: { error: "Test unavailable" } }),
    { times: 1 },
  );
  await page.goto("/");
  await expect(page.locator("main [role=alert]")).toContainText(
    "Test unavailable",
  );
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.getByLabel("Demo role")).toBeVisible({ timeout: 15000 });
});
