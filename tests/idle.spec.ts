import { test, expect } from "@playwright/test";

test.use({ launchOptions: { channel: "chrome" } });

test("abandoned demo tabs stop polling until the visitor interacts", async ({
  page,
}) => {
  let reads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api")) reads++;
  });
  await page.clock.install();
  await page.goto("http://localhost:3000");
  await expect(page.getByText("Good help,")).toBeVisible();
  const initial = reads;
  await page.clock.fastForward(150000);
  await page.clock.fastForward(300000);
  expect(reads).toBe(initial);
  await page.getByRole("button", { name: "Plumbing", exact: true }).click();
  await page.clock.fastForward(25000);
  await expect.poll(() => reads).toBe(initial + 1);
});
