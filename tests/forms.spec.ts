import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL || "http://localhost:3000",
});
test("account forms, booking estimate and provider edits at desktop and phone widths", async ({
  page,
}) => {
  test.setTimeout(95000);
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  const click = (name: string) =>
    dialog.getByRole("button", { name, exact: true }).click();
  const nav = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  async function inspect(name: string) {
    await expect(dialog).toBeVisible();
    for (const [width, height] of [
      [1280, 832],
      [390, 844],
      [320, 620],
      [390, 460],
    ]) {
      await page.setViewportSize({ width, height });
      await dialog.evaluate((el) => (el.scrollTop = 0));
      await expect
        .poll(() => dialog.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThan(2);
      if (width === 1280 || height === 844)
        await page.screenshot({
          path: ".local-tools/" + name + width + ".png",
        });
      if (name === "booking" || name === "profile")
        await expect(dialog.locator(".commitBar button")).toBeInViewport({
          ratio: 1,
        });
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await nav("Sign in");
  await inspect("login");
  await click("Create account");
  await inspect("signup");
  await dialog.getByLabel("Email", { exact: true }).fill("test@example.org");
  await click("Show password");
  await expect(dialog.locator("[name=password]")).toHaveAttribute(
    "type",
    "text",
  );
  await click("Back to sign in");
  await click("Forgot password?");
  await expect(dialog.getByLabel("Email", { exact: true })).toHaveValue(
    "test@example.org",
  );
  await click("Close");
  await nav("Plumbing");
  await nav("View Tunde Bello");
  await inspect("booking");
  await click("Add an hour");
  await expect(dialog.locator(".commitBar")).toContainText("₦10,500");
  await dialog.locator("[name=task]").fill("Adjust the tap");
  await page.setViewportSize({ width: 390, height: 440 });
  await dialog.locator("[name=address]").fill("Demo Lane");
  await expect(dialog.locator("[name=address]")).toBeInViewport();
  await click("Close");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Demo role").selectOption("pro1");
  await expect(page.getByText("Tunde Bello · 0 active")).toBeVisible();
  await nav("Work");
  await nav("Edit profile");
  await inspect("profile");
  await dialog.locator("[name=rate]").fill("6500");
  await expect(dialog.locator(".livePrice")).toContainText("₦6,500");
  await click("Save profile");
  await expect(dialog).not.toBeVisible({ timeout: 15000 });
  await expect(page.locator(".rates")).toContainText("₦6,500");
});
