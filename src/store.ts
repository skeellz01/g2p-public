import { thread, preferences, blockedBy, summaries } from "./conversations";
import { entries, walletCommand } from "./finance";
import { balances, netEarned } from "./model";
import { z } from "zod";
export async function chat(space: string, user: string, c: Command) {
  const db = await connect();
  try {
    await db.query("begin");
    const result = await thread(db, space, user, c);
    await db.query("commit");
    return result;
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
}
import { intent, matches, sandboxEnabled, initialize } from "./payment";
import { Pool, PoolClient } from "pg";
import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import { Command, ensure, execute, person, recover, seed } from "./engine";
import { Gig, hour, Person, View } from "./model";

let pool: Pool | undefined;
async function connect() {
  if (!pool) {
    const config = await createDatabaseConnector().pgConfig();
    pool ??= new Pool({ ...config, max: 4, connectionTimeoutMillis: 5000 });
  }
  return pool.connect();
}
async function persist(db: PoolClient, space: string, g: Gig) {
  await db.query(
    "insert into gigs values ($1,$2,$3,$4,$5) on conflict(space,id) do update set detail=excluded.detail",
    [space, g.id, g.buyer, g.worker, g],
  );
  const entries: Record<string, number | undefined> = {};
  if (g.history.some((x) => x.startsWith("Funded")))
    entries.reserve =
      g.cap +
      g.travel -
      g.history.filter((h) => h.startsWith("Accept extension")).length * g.rate;
  g.history
    .filter((h) => h.startsWith("Accept extension"))
    .forEach((_, i) => (entries["extension-" + i] = g.rate));
  if (g.caseFile?.credit) entries.remedy = g.caseFile.credit;
  if (g.end) {
    entries.refund = g.refund;
    entries.labour = g.labour;
    entries.transport = g.fare;
  }
  if (g.fee !== undefined) {
    entries.commission = g.fee;
    entries.payout = netEarned(g) - g.fee;
  }
  for (const [key, value] of Object.entries(entries))
    await db.query(
      "insert into transfers values($1,$2,$3,$4) on conflict do nothing",
      [space, g.id, key, value],
    );
}
export async function market(
  space: string,
  user: string,
  name: string,
  c: Command,
  provider?: { email?: string; receipt?: unknown },
): Promise<View & { checkout?: string }> {
  const db = await connect(),
    demo = space !== "members";
  try {
    await db.query("begin");
    await db.query("set local statement_timeout='5s'");
    const fresh = (
      await db.query(
        "insert into markets(space) values($1) on conflict do nothing returning space",
        [space],
      )
    ).rowCount;
    await db.query("update markets set touched=now() where space=$1", [space]);
    const t = Date.now();
    const people: Person[] = (
      await db.query("select profile from people where space=$1 order by id", [
        space,
      ])
    ).rows.map((r) => r.profile);
    const jobs: Gig[] = (
      await db.query(
        "select detail from gigs where space=$1 order by (detail->>'created')::bigint desc",
        [space],
      )
    ).rows.map((r) => r.detail);
    const old = new Map(people.map((p) => [p.id, JSON.stringify(p)])),
      before = new Map(jobs.map((g) => [g.id, JSON.stringify(g)]));
    if (fresh && demo) {
      people.push(person("buyer", "Ife James"), ...seed(t));
      const past = t - 72 * hour;
      const sample = execute(
        people,
        jobs,
        "buyer",
        {
          action: "Book",
          id: "pro0",
          request: crypto.randomUUID(),
          data: {
            task: "Move-in clean",
            address: "Sample house, Lekki",
            hours: 2,
            offer: 3500,
            expectedRate: 3500,
            expectedTravel: 500,
          },
        },
        past,
      )!;
      for (const action of [
        "Accept",
        "Fund",
        "Depart",
        "Arrive",
        "Request start",
        "Confirm start",
        "Finish",
        "Review",
      ]) {
        execute(
          people,
          jobs,
          ["Fund", "Confirm start", "Review"].includes(action)
            ? "buyer"
            : "pro0",
          {
            action,
            id: sample.id,
            request: crypto.randomUUID(),
            data:
              action === "Review"
                ? {
                    rating: 5,
                    feedback: "Careful with the floors and right on time.",
                  }
                : undefined,
          },
          past + (["Finish", "Review"].includes(action) ? hour : 0),
        );
      }
      people[1].until = t + 4 * hour;
    }
    let checkout: string | undefined;
    const order = jobs.find((g) => g.id === c.id);
    if (provider?.receipt !== undefined) {
      ensure(order && matches(intent(order), provider.receipt));
      user = order.buyer;
    }
    if (!demo && !people.some((p) => p.id === user))
      people.push(person(user, name));
    const me = people.find((p) => p.id === user);
    ensure(me);
    recover(jobs, t);
    const prefs = await preferences(db, space, user);
    const reverse = await blockedBy(db, space, user);
    const blocked = (id: string) =>
      prefs.blocked.includes(id) || reverse.includes(id);
    let audit = false,
      gig: Gig | undefined;
    if (
      c.action !== "Read" &&
      !(
        await db.query(
          "select 1 from activity where space=$1 and actor=$2 and request=$3",
          [space, user, c.request],
        )
      ).rowCount
    ) {
      if (
        ["Block", "Unblock", "Mute", "Unmute", "Previews", "Report"].includes(
          c.action,
        )
      ) {
        const id = c.id || "";
        if (c.action === "Previews") prefs.previews = z.boolean().parse(c.data);
        else if (c.action === "Mute" || c.action === "Unmute") {
          ensure(order && [order.buyer, order.worker].includes(user));
          prefs.muted = prefs.muted.filter((x) => x !== id);
          if (c.action === "Mute") prefs.muted.push(id);
        } else {
          ensure(
            id !== user &&
              people.some((p) => p.id === id) &&
              jobs.some(
                (g) =>
                  [g.buyer, g.worker].includes(user) &&
                  [g.worker, g.buyer].includes(id),
              ),
          );
          if (c.action === "Report")
            await db.query("insert into incidents values($1,$2,$3,$4,$5,$6)", [
              space,
              user,
              c.request,
              id,
              z.string().trim().min(4).max(600).parse(c.data),
              t,
            ]);
          else {
            prefs.blocked = prefs.blocked.filter((x) => x !== id);
            if (c.action === "Block") prefs.blocked.push(id);
          }
        }
        await db.query(
          "insert into member_settings values($1,$2,$3) on conflict(space,owner_id) do update set prefs=excluded.prefs",
          [space, user, prefs],
        );
        audit = true;
      } else if (
        [
          "Top up",
          "Cash out",
          "Withdraw",
          "Cancel payout",
          "Confirm payout",
        ].includes(c.action)
      ) {
        await walletCommand(db, space, user, c, people, jobs, t);
        audit = true;
      } else if (
        c.action === "Fund" &&
        !demo &&
        sandboxEnabled() &&
        !provider?.receipt
      ) {
        ensure(
          order &&
            order.buyer === user &&
            order.status === "Accepted" &&
            provider?.email,
        );
        checkout = await initialize(intent(order), provider.email);
      } else {
        if (c.action === "Book") ensure(!blocked(c.id || ""));
        if (order && ["Accept", "Counter"].includes(c.action))
          ensure(!blocked(order.buyer === user ? order.worker : order.buyer));
        let use = 0;
        if (order && ["Fund", "Accept extension"].includes(c.action)) {
          ensure([order.buyer, order.worker].includes(user));
          const balance = balances(
            jobs,
            order.buyer,
            await entries(db, space, order.buyer),
            t,
          );
          if (c.action === "Accept extension")
            ensure(
              balance.available >= order.rate,
              "The customer needs enough wallet credit for another hour.",
            );
          else if (!provider?.receipt)
            use = Math.min(order.cap + order.travel, balance.available);
        }
        gig = execute(people, jobs, user, c, t);
        if (gig && c.action === "Fund") gig.walletUsed = use;
        audit = true;
      }
    }
    for (const p of people)
      if (old.get(p.id) !== JSON.stringify(p))
        await db.query(
          "insert into people values ($1,$2,$3) on conflict(space,id) do update set profile=excluded.profile",
          [space, p.id, p],
        );
    // Release expired claims before inserting a replacement.
    for (const g of [...jobs].reverse())
      if (before.get(g.id) !== JSON.stringify(g)) await persist(db, space, g);
    if (audit)
      await db.query(
        "insert into activity(space,actor,request,action,gig) values($1,$2,$3,$4,$5)",
        [space, user, c.request, c.action, gig?.id],
      );
    const cash = await entries(db, space, user);
    const threads = await summaries(db, space, user, prefs.previews);
    const reports = (
      await db.query(
        "select subject,created from incidents where space=$1 and owner_id=$2 order by created desc limit 50",
        [space, user],
      )
    ).rows.map((r) => ({ ...r, created: Number(r.created) }));
    await db.query("commit");
    const mine = jobs.filter((g) => g.buyer === user || g.worker === user);
    return {
      checkout,
      cash,
      prefs,
      reports,
      me: user,
      now: t,
      demo,
      expired: me.until > 0 && me.until <= t,
      people: people
        .filter(
          (p) =>
            demo ||
            p.skill ||
            p.id === user ||
            mine.some((g) => g.buyer === p.id),
        )
        .map((p) =>
          p.id === user || (p.skill && !blocked(p.id))
            ? p
            : { ...person(p.id, p.name), avatar: p.avatar },
        ),
      jobs: mine
        .map((g) => ({
          ...g,
          chat: {
            unread: 0,
            ...threads.get(g.id),
            blocked: blocked(g.buyer === user ? g.worker : g.buyer),
          },
        }))
        .map((g) =>
          g.buyer === user
            ? g
            : {
                ...g,
                walletUsed: undefined,
                address: g.history.some((h) => h.startsWith("Funded"))
                  ? g.address
                  : "Hidden until funded",
              },
        ),
    };
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
}
