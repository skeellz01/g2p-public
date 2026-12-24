import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL ?? "http://localhost:3000",
});
test("search, filters and cross-page booking links work on small screens", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const nav = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await nav("My gigs");
  await page.getByRole("button", { name: /^Active 0/ }).click();
  await expect(page.getByText("No active gigs")).toBeVisible();
  await page.getByRole("button", { name: /^Past 1/ }).click();
  await page.getByLabel("Search gigs").fill("Nobody");
  await expect(page.getByText("No matching gigs")).toBeVisible();
  await page.locator(".miniBalance").click();
  await page.getByText("View gig", { exact: true }).first().click();
  await expect(page.locator("article.job")).toBeFocused();
  await nav("Messages");
  await page.getByLabel("Search conversations").fill("test");
  await expect(page.getByText("No conversations found")).toBeVisible();
  await page.getByLabel("Search conversations").fill("Amaka");
  await page.locator(".threadRow").click();
  await expect(page.getByPlaceholder("Write a message…")).toBeVisible();
  await nav("Work");
  await expect(page.getByText("Start taking bookings")).toBeVisible();
  await page.getByLabel("Demo role").selectOption("pro0");
  await expect(page.getByText(/Amaka Obi · 0 active/)).toBeVisible();
  await nav("Work");
  await expect(page.getByText("Availability", { exact: true })).toBeVisible();
  await page.screenshot({ path: ".local-tools/workerUi.png", fullPage: true });
  await nav("Manage payouts");
  await expect(
    page.getByRole("button", { name: "Withdraw", exact: true }),
  ).toBeVisible();
});
