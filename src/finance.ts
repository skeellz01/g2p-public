import { PoolClient } from "pg";
import { z } from "zod";
import { Command, ensure, execute } from "./engine";
import { balances, Cash, commission, Gig, netEarned, Person } from "./model";

export async function entries(
  db: PoolClient,
  space: string,
  user: string,
): Promise<Cash[]> {
  const result = await db.query(
    "select * from cash_events where space=$1 and owner_id=$2 order by created desc",
    [space, user],
  );
  return result.rows.map((r) => ({
    request: r.request,
    kind: r.kind,
    kobo: Number(r.kobo),
    fee: Number(r.fee),
    status: r.status,
    created: Number(r.created),
    gig: r.gig,
  }));
}
export async function walletCommand(
  db: PoolClient,
  space: string,
  user: string,
  c: Command,
  people: Person[],
  jobs: Gig[],
  t: number,
) {
  const cash = await entries(db, space, user);
  const funds = balances(jobs, user, cash, t);
  const { action: a, request, id, data } = c;
  if (a === "Cancel payout" || a === "Confirm payout") {
    const row = cash.find((r) => r.request === id);
    ensure(row?.status === "Queued");
    if (a === "Confirm payout" && row.gig)
      execute(
        people,
        jobs,
        user,
        { action: "Withdraw", id: row.gig, request },
        t,
      );
    await db.query(
      "update cash_events set status=$4 where space=$1 and owner_id=$2 and request=$3",
      [space, user, id, a === "Confirm payout" ? "Paid" : "Cancelled"],
    );
    return;
  }
  const order = funds.eligible.find((g) => g.id === id);
  const kind =
    a === "Top up" ? "Deposit" : a === "Cash out" ? "Withdrawal" : "Earnings";
  if (kind === "Earnings")
    ensure(order, "These earnings are held or already withdrawn.");
  const k =
    order && kind === "Earnings"
      ? netEarned(order)
      : z.number().int().min(1).max(100000000).parse(data);
  if (kind === "Withdrawal")
    ensure(funds.available >= k, "Insufficient wallet funds.");
  if (kind === "Deposit")
    ensure(funds.available + k <= 1000000000, "Demo balance limit reached.");
  ensure(
    cash.length < 500 && cash.filter((r) => t - r.created < 60000).length < 15,
    "Demo transaction limit reached.",
  );
  await db.query("insert into cash_events values($1,$2,$3,$4,$5,$6,$7,$8,$9)", [
    space,
    user,
    request,
    kind,
    kind === "Earnings" ? id : null,
    k,
    kind === "Earnings" ? commission(k) : 0,
    kind === "Deposit" ? "Paid" : "Queued",
    t,
  ]);
}
