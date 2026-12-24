import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL ?? "http://localhost:3000",
});
test("two parties settle a funded gig", async ({ page: p }) => {
  test.setTimeout(process.env.G2P_PREVIEW_URL ? 120000 : 45000);
  p.setDefaultTimeout(process.env.G2P_PREVIEW_URL ? 15000 : 4500);
  await p.goto("/");
  const click = async (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await expect(p.getByText("Good help,")).toBeVisible();
  await p.screenshot({ path: ".local-tools/desktop.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: ".local-tools/mobile.png" });
  await p.getByLabel("Demo role").selectOption("pro1");
  await expect(p.getByText("Tunde Bello · 0 active")).toBeVisible();
  await click("Work");
  await p.getByRole("button", { name: /Go offline/ }).click();
  await click("Go online for 4 hours");
  await expect(p.getByText(/Go offline/)).toBeVisible();
  await p.getByLabel("Demo role").selectOption("buyer");
  await expect(p.getByText("Ife James · 0 active")).toBeVisible();
  await click("Explore");
  await click("Plumbing");
  await click("View Tunde Bello");
  await p.getByPlaceholder(/Describe/).fill("Kitchen tap");
  await p.getByPlaceholder(/fictional/).fill("Test street");
  await click("Send request");
  const gig = p.locator("article").filter({ hasText: "Kitchen tap" });
  const act = async (name: string) =>
    gig.getByRole("button", { name, exact: true }).click();
  await act("Switch to worker →");
  await act("Accept");
  await expect(gig.getByText("Accepted", { exact: true })).toBeVisible();
  await act("Switch to customer →");
  await act("Fund ₦5,500 · demo");
  await expect(gig.getByText("Funded", { exact: true })).toBeVisible();
  await act("Switch to worker →");
  for (const step of ["Depart", "Arrive", "Request start"]) await act(step);
  await expect(gig.getByText("Confirm start", { exact: true })).toBeVisible();
  await act("Switch to customer →");
  await act("Confirm start");
  await expect(gig.locator(".timer")).toContainText("00:00:01");
  await p.reload();
  await click("My gigs");
  await act("Finish");
  await expect(gig.getByText(/Refunded/)).toBeVisible();
  await act("Dispute");
  await gig
    .getByLabel("Reason and details")
    .fill("Please check the travel fee.");
  await act("Confirm dispute");
  await act("Propose refund");
  await gig.getByLabel(/Refund in naira/).fill("100");
  await act("Confirm propose refund");
  await expect(
    gig.getByText("Waiting for the other participant."),
  ).toBeVisible();
  await act("Switch to worker →");
  await act("Accept resolution");
  await expect(gig.getByText(/credited to the customer/)).toBeVisible();
  await gig.locator(".caseFile").screenshot({ path: ".local-tools/case.png" });
  await click("Work");
  await expect(
    p.getByText("Gross earnings").locator("..").locator("h2"),
  ).not.toHaveText("₦0");
});
