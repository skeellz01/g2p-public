import { test, expect, APIRequestContext } from "@playwright/test";
test.use({
  baseURL: "http://localhost:3000",
  launchOptions: { channel: "chrome" },
});
async function member(ctx: APIRequestContext, name: string) {
  const email = crypto.randomUUID() + "@example.org",
    password = crypto.randomUUID();
  const post = async (action: string, data?: unknown, id?: string) => {
    const r = await ctx.post("http://localhost:3000/api", {
      headers: { "x-g2p": "1", Origin: "http://localhost:3000" },
      data: ["Register", "Login"].includes(action)
        ? { action, name, email, password }
        : { action, id, data, request: crypto.randomUUID() },
    });
    expect(r.ok()).toBeTruthy();
    return r.json();
  };
  await post("Register");
  const mail = "http://localhost:8025/api/v1/";
  let id = "";
  await expect
    .poll(async () => {
      const list = await (await ctx.get(mail + "messages")).json();
      id = list.messages.find(
        (m: { To: { Address: string }[] }) => m.To[0].Address === email,
      )?.ID;
      return !!id;
    })
    .toBe(true);
  const letter = await (await ctx.get(mail + "message/" + id)).json();
  const url = (letter.Text + " " + letter.HTML)
    .match(/https?:\/\/localhost:3001\/auth\/verify-email\?[^\s<>"']+/)?.[0]
    ?.replaceAll("&amp;", "&");
  await ctx.get(url!);
  await post("Login");
  return post;
}
test("signed-in workers publish rounded pins, signed-in customers find and book them", async ({
  page,
  playwright,
}) => {
  test.setTimeout(45000);
  const ctx = await playwright.request.newContext();
  const name = "Lagos Pro " + crypto.randomUUID().slice(0, 5);
  const worker = await member(ctx, name);
  await worker("Profile", {
    name,
    area: "Lekki Phase 1",
    skill: "Repairs",
    rate: 2400,
    travel: 100,
    flex: false,
    years: 4,
    bio: "Local repairs",
    radius: 12,
    point: [6.438572, 3.478581],
  });
  await worker("Verify");
  await worker("Available");
  const customer = await member(page.request, "Test Customer");
  const data = await customer("Read");
  expect(
    data.people.find((p: { name: string }) => p.name === name).point,
  ).toEqual([6.44, 3.48]);
  await page.goto("/");
  await page.getByLabel("Search services").fill(name);
  await page.getByRole("button", { name: "Show " + name + " on map" }).click();
  await page.getByRole("button", { name: "Book", exact: true }).click();
  await page.getByPlaceholder(/Describe/).fill("Repair cabinet");
  await page.getByPlaceholder(/fictional/).fill("Demo Lane");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Repair cabinet")).toBeVisible();
  expect((await worker("Read")).jobs[0].task).toBe("Repair cabinet");
  const gig = (await worker("Read")).jobs[0].id;
  await worker("Post", { body: "I can bring the tools." }, gig);
  expect((await customer("Read")).jobs[0].chat.unread).toBe(1);
  const thread = await customer("Thread", {}, gig);
  expect(thread.posts[0].body).toBe("I can bring the tools.");
  await customer("Thread", { seen: thread.posts[0].seq }, gig);
  expect((await worker("Thread", {}, gig)).read).toBe(thread.posts[0].seq);
  await worker("Offline");
  await page.getByText("Try the interactive demo", { exact: false }).click();
  await page.getByText("Back to account").click();
  await expect(
    page.getByRole("button", { name: "Test Customer" }),
  ).toBeVisible();
  await ctx.dispose();
});
