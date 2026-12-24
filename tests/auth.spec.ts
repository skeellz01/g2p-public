import { test, expect } from "@playwright/test";
test.use({ launchOptions: { channel: "chrome" } });
test("email verification and sessions on local Amplify", async ({ page }) => {
  const request = page.request;
  const email = crypto.randomUUID() + "@example.org",
    password = crypto.randomUUID();
  const post = (action: string, data = {}) =>
    request.post("http://localhost:3000/api", {
      headers: { "x-g2p": "1", Origin: "http://localhost:3000" },
      data: { action, ...data },
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const click = (name: string) =>
    dialog.getByRole("button", { name, exact: true }).click();
  await click("Create account");
  await dialog.locator("[name=name]").fill("Local Tester");
  await dialog.locator("[name=email]").fill(email);
  await dialog.locator("[name=password]").fill(password);
  await click("Create account");
  await expect(dialog.getByRole("status")).toContainText("verify your email");
  expect((await post("Login", { email, password })).ok()).toBeFalsy();
  const mail = "http://localhost:8025/api/v1/";
  let id = "";
  await expect
    .poll(async () => {
      const list = await (await request.get(mail + "messages")).json();
      id = list.messages.find(
        (m: { To: { Address: string }[] }) => m.To[0].Address === email,
      )?.ID;
      return !!id;
    })
    .toBe(true);
  const letter = await (await request.get(mail + "message/" + id)).json();
  const url = (letter.Text + " " + letter.HTML)
    .match(/https?:\/\/localhost:3001\/auth\/verify-email\?[^\s<>"']+/)?.[0]
    ?.replaceAll("&amp;", "&");
  expect(!!url).toBe(true);
  await request.get(url!);
  await dialog.locator("[name=password]").fill(password);
  await click("Sign in");
  await expect(page.getByRole("button", { name: "Local Tester" })).toBeVisible({
    timeout: 15000,
  });
  const read = async () =>
    (await post("Read", { request: crypto.randomUUID(), as: "pro0" })).json();
  const v = await read();
  expect(v.demo).toBe(false);
  expect(v.me).not.toBe("pro0");
  expect((await post("Logout")).ok()).toBeTruthy();
  expect((await read()).demo).toBe(true);

  expect((await post("Forgot", { email })).ok()).toBeTruthy();
  const previous = id;
  await expect
    .poll(async () => {
      const list = await (await request.get(mail + "messages")).json();
      id = list.messages.find(
        (m: { To: { Address: string }[]; ID: string }) =>
          m.To[0].Address === email && m.ID !== previous,
      )?.ID;
      return !!id;
    })
    .toBe(true);
  const resetMail = await (await request.get(mail + "message/" + id)).json();
  const link = (resetMail.Text + " " + resetMail.HTML)
    .match(/https?:\/\/localhost:3001\/auth\/reset-password\/[^\s<>"']+/)?.[0]
    ?.replaceAll("&amp;", "&");
  expect(!!link).toBeTruthy();
  const redirect = await request.get(link!, { maxRedirects: 0 });
  const reset = new URL(redirect.headers().location).searchParams.get("token");
  expect(!!reset).toBeTruthy();
  const fresh = crypto.randomUUID();
  expect((await post("Reset", { password: fresh, reset })).ok()).toBeTruthy();
  expect((await post("Login", { email, password: fresh })).ok()).toBeTruthy();
});
