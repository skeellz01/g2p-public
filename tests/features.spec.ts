import { test, expect } from "@playwright/test";
import { balances, type Gig } from "../src/model";
test.use({
  launchOptions: { channel: "chrome" },
  baseURL: process.env.G2P_PREVIEW_URL ?? "http://localhost:3000",
});
test.setTimeout(120000);
test("private messages, wallet accounting, bilateral changes and settlement", async ({
  request,
  page,
}) => {
  let id: string | undefined;
  async function api(
    as: string,
    action: string,
    data?: unknown,
    status = 200,
    key: string = crypto.randomUUID(),
  ) {
    const r = await request.post("/api", {
      headers: { "x-g2p": "1" },
      data: { action, as, id, data, request: key },
    });
    expect(r.status(), action + " " + (r.ok() ? "" : await r.text())).toBe(
      status,
    );
    return r.json();
  }
  const b = "buyer",
    w = "pro1";
  const initial = await api(b, "Read");
  await api(b, "Top up", 1500000);
  id = w;
  const job = (v: { jobs: Gig[] }) =>
    v.jobs.find((g) => g.task === "Repair tap")!;
  id = job(
    await api(b, "Book", {
      task: "Repair tap",
      address: "Demo Road",
      hours: 1,
      offer: 5000,
      expectedRate: 5000,
      expectedTravel: 500,
    }),
  ).id;
  await api("pro2", "Thread", {}, 409);
  const nonce = crypto.randomUUID();
  for (let i = 0; i < 2; i++)
    await api(w, "Post", { body: "Ready?" }, 200, nonce);
  const posts = (await api(b, "Thread", {})).posts;
  expect(posts).toHaveLength(1);
  await api(b, "Thread", { seen: posts[0].seq });
  expect((await api(w, "Thread", {})).read).toBe(posts[0].seq);
  const counter = job(await api(w, "Counter", { rate: 5500 }));
  await api(b, "Accept", { version: counter.offerVersion });
  expect(job(await api(b, "Fund")).walletUsed).toBe(600000);
  for (const a of ["Depart", "Arrive", "Request start"]) await api(w, a);
  await api(b, "Confirm start");
  const ext = job(await api(w, "Extend")).extension!;
  await api(w, "Accept extension", ext.id, 409);
  expect(job(await api(b, "Accept extension", ext.id)).walletUsed).toBe(
    1150000,
  );
  await api(b, "Finish");
  await api(b, "Dispute", { reason: "Travel", details: "Fare correction" });
  await api(w, "Respond", "Agreed");
  const photo = (await page.screenshot({ type: "jpeg" })).toString("base64");
  expect(
    (
      await api(b, "Post", { body: "Receipt", category: "evidence", photo })
    ).posts.at(-1).photo,
  ).toBeTruthy();
  const proposal = job(await api(b, "Propose refund", 25000)).caseFile!
    .proposal!;
  await api(b, "Accept resolution", proposal.id, 409);
  await api(w, "Accept resolution", proposal.id);
  await api(w, "Accept resolution", proposal.id, 409);
  const v = await api(b, "Read");
  expect(balances(v.jobs, b, v.cash, v.now).available).toBe(
    balances(initial.jobs, b, initial.cash, initial.now).available +
      1500000 -
      1150000 +
      job(v).refund! +
      25000,
  );
  const gig = id;
  id = w;
  await api(b, "Block");
  id = gig;
  await api(w, "Post", { body: "blocked" }, 409);
  id = initial.jobs[0].id;
  const q = await api("pro0", "Withdraw");
  id = q.cash[0].request;
  await api("pro0", "Cancel payout");
  id = initial.jobs[0].id;
  id = (await api("pro0", "Withdraw")).cash[0].request;
  expect((await api("pro0", "Confirm payout")).cash[0].status).toBe("Paid");
});
test("conversation delivers across tabs and renders a read receipt", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "My gigs", exact: true }).click();
  await page.getByRole("button", { name: /Message Amaka/ }).click();
  const other = await context.newPage();
  await other.setViewportSize({ width: 390, height: 844 });
  await other.goto("/");
  await other.getByLabel("Demo role").selectOption("pro0");
  await other.getByRole("button", { name: "My gigs", exact: true }).click();
  await other.getByRole("button", { name: /Message Ife/ }).click();
  await page
    .getByPlaceholder("Write a message…")
    .fill("Can we meet at the gate?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(other.locator(".bubble")).toContainText("meet at the gate", {
    timeout: 18000,
  });
  await expect(page.locator(".bubble")).toContainText("Read", {
    timeout: 18000,
  });
  await other.screenshot({ path: ".local-tools/conversation.png" });
  await page.getByRole("button", { name: "Wallet", exact: true }).click();
  await page.screenshot({ path: ".local-tools/wallet.png" });
});
test("wallet holds a cash-out, restores cancelled funds and exports history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Wallet");
  await click("Top up");
  await page.getByLabel("Top up amount in naira").fill("2000");
  await click("Confirm top up");
  await expect(page.locator(".balance h2")).toHaveText("₦5,500", {
    timeout: 15000,
  });
  await click("Cash out");
  await page.getByLabel("Cash out amount in naira").fill("1500");
  await click("Confirm cash out");
  await expect(page.locator(".balance h2")).toHaveText("₦4,000", {
    timeout: 15000,
  });
  await click("Cancel payout");
  await expect(page.locator(".balance h2")).toHaveText("₦5,500", {
    timeout: 15000,
  });
  const download = page.waitForEvent("download");
  await page.getByText("Download statement").click();
  expect((await download).suggestedFilename()).toBe("g2p-statement.csv");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
