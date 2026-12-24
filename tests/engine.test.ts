import test from "node:test";
import assert from "node:assert/strict";
import { execute, person, recover, seed } from "../src/engine";
import { cost, Gig, hour, actions } from "../src/model";
const t = 1700000000000;
function setup() {
  const people = [person("buyer", "Customer"), ...seed(t)];
  const jobs: Gig[] = [];
  const book = {
    task: "Clean kitchen",
    address: "Test address",
    hours: 1,
    offer: 3500,
    expectedRate: 3500,
    expectedTravel: 500,
  };
  const run = (action: string, user = "buyer", ms = 0, data?: unknown) =>
    execute(
      people,
      jobs,
      user,
      {
        request: crypto.randomUUID(),
        action,
        id: action === "Book" ? "pro0" : jobs[0]?.id,
        data,
      },
      t + ms,
    );
  const g = run("Book", "buyer", 0, book)!;
  function fund() {
    run("Accept", "pro0");
    run("Fund");
  }
  function start() {
    fund();
    for (const a of ["Depart", "Arrive", "Request start"]) run(a, "pro0");
    run("Confirm start");
  }
  return { run, g, people, jobs, book, fund, start };
}
test("round half up once with no minimum", () => {
  assert.equal(cost(1800000, 1), 1);
  assert.equal(cost(100000, 0), 0);
  assert.equal(cost(350000, hour / 2), 175000);
});
test("only participants, correct role, no money override or double funding", () => {
  const { run, g } = setup();
  assert.throws(() => run("Accept"));
  assert.throws(() => run("Accept", "pro1"));
  assert.throws(() => run("Confirm start"));
  run("Accept", "pro0");
  assert.throws(() => run("Fund", "buyer", 0, { amount: 1 }));
  run("Fund");
  assert.throws(() => run("Fund"));
  assert.equal(g.status, "Funded");
});
test("departure and cancellation determine travel charge", () => {
  for (const actor of ["buyer", "pro0"])
    for (const depart of [true, false]) {
      const { fund, g, run } = setup();
      fund();
      if (depart) run("Depart", "pro0");
      run("Cancel", actor);
      assert.equal(g.fare, depart && actor === "buyer" ? 50000 : 0);
      assert.equal(g.refund! + g.fare!, 400000);
    }
});
test("cutoff survives downtime and listing changes", () => {
  const { start, people, g, jobs, run } = setup();
  start();
  people[1].rate = 1;
  recover(jobs, t + hour * 4);
  assert.equal(g.end, t + hour);
  assert.equal(g.labour, 350000);
  assert.throws(() => run("Finish"));
  assert.throws(() => run("Withdraw", "pro0", hour * 48));
  run("Withdraw", "pro0", hour * 49);
  assert.equal(g.fee, 48000);
  assert.throws(() => run("Withdraw", "pro0", hour * 49));
});
test("disputes freeze earnings and reviews cannot repeat", () => {
  const { start, run, g } = setup();
  start();
  run("Finish", "pro0", hour / 2);
  assert.equal(g.refund, 175000);
  run("Review", "buyer", hour, { rating: 4, feedback: "Good" });
  assert.ok(!actions(g, "buyer", t + hour).includes("Review"));
  run("Dispute", "buyer", hour, "Damaged equipment");
  assert.throws(() => run("Withdraw", "pro0", hour * 60));
});
test("expired availability and invalid terms fail", () => {
  const { run, book, jobs } = setup();
  recover(jobs, t + hour);
  assert.equal(jobs[0].status, "Expired");
  assert.throws(() => run("Book", "buyer", 4 * hour, book));
  assert.throws(() => run("Book", "buyer", hour, { ...book, offer: 1 }));
});
test("A rejected proposal never releases a disputed payout, escalation freezes offers", () => {
  const { start, run, g } = setup();
  start();
  run("Finish", "buyer", hour);
  run("Dispute", "pro0", hour, { reason: "Billing", details: "Please check" });
  assert.throws(() => run("Propose refund", "buyer", hour, 400001));
  run("Propose refund", "buyer", hour, 12000);
  run("Reject resolution", "pro0", hour, g.caseFile!.proposal!.id);
  run("Escalate", "pro0", hour);
  assert.throws(() => run("Propose refund", "buyer", hour, 12000));
  assert.throws(() => run("Withdraw", "pro0", 50 * hour));
  assert.throws(() => run("Close case", "buyer", 50 * hour));
  run("Close case", "pro0", 50 * hour);
  run("Withdraw", "pro0", 50 * hour);
  assert.equal(g.fee, 48000);
});
test("An agreed refund reduces the commission base and respects the original hold", () => {
  const { start, run, g } = setup();
  start();
  run("Finish", "buyer", hour);
  run("Dispute", "buyer", hour, "Travel correction");
  run("Propose refund", "pro0", hour, 50000);
  run("Accept resolution", "buyer", hour, g.caseFile!.proposal!.id);
  assert.throws(() => run("Withdraw", "pro0", 48 * hour));
  run("Withdraw", "pro0", 49 * hour);
  assert.equal(g.fee, 42000);
});
