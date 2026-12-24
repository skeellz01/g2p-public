import { test, expect } from "@playwright/test";
test("isolates visitors, rejects amount injection, replays and conflicting actions safely", async ({
  request,
  playwright,
}) => {
  const other = await playwright.request.newContext();
  const post = (
    action: string,
    as = "buyer",
    id?: string,
    data?: unknown,
    ctx = request,
    key = crypto.randomUUID(),
  ) =>
    ctx.post(
      new URL("/api", process.env.G2P_PREVIEW_URL ?? "http://localhost:3000")
        .href,
      {
        headers: { "x-g2p": "1" },
        data: { action, as, id, data, request: key },
      },
    );
  await post("Read");
  const key = crypto.randomUUID();
  const data = {
    task: "Test job",
    address: "Private location",
    hours: 1,
    offer: 5000,
    expectedRate: 5000,
    expectedTravel: 500,
  };
  const book = () => post("Book", "buyer", "pro1", data, request, key);
  await Promise.all([book(), book()]);
  const jobs = (await (await post("Read", "pro1")).json()).jobs;
  expect(jobs).toHaveLength(1);
  const id = jobs[0].id;
  expect(jobs[0].address).not.toBe(data.address);
  expect((await post("Accept", "pro1", id, undefined, other)).status()).toBe(
    409,
  );
  expect((await post("Accept", "pro2", id)).status()).toBe(409);
  const race = await Promise.all([
    post("Accept", "pro1", id),
    post("Decline", "pro1", id),
  ]);
  expect(race.map((r) => r.status()).sort()).toEqual([200, 409]);
  expect((await post("Fund", "buyer", id, { amount: 1 })).ok()).toBeFalsy();
  await other.dispose();
});
