import { netEarned, commission, money } from "./model";
import { distance } from "./model";
import { coarse } from "./locations";
import {
  actions,
  busy,
  cost,
  finished,
  Gig,
  hour,
  Person,
  services,
  Status,
  areas,
} from "./model";
import { z } from "zod";
export class Invalid extends Error {}
export function ensure(
  ok: unknown,
  message = "This action is unavailable. Refresh and try again.",
): asserts ok {
  if (!ok) throw new Invalid(message);
}
const label = (n: number) => z.string().trim().min(2).max(n);
const amount = z.number().int().min(100).max(1000000);
export const input = z
  .object({
    action: label(32),
    request: z.uuid(),
    id: z.string().max(100).optional(),
    data: z.unknown().optional(),
  })
  .strict();
export type Command = z.infer<typeof input>;
export function person(id: string, name: string): Person {
  return {
    id,
    name,
    area: "Lekki Phase 1",
    skill: "",
    bio: "",
    rate: 300000,
    travel: 50000,
    until: 0,
    radius: 20,
    verified: false,
    years: 1,
    avatar: 0,
    count: 0,
    stars: 0,
    flex: false,
  };
}
export function seed(now: number) {
  return [
    "Amaka Obi",
    "Tunde Bello",
    "Seyi Aina",
    "Emeka Eze",
    "Bisi Lawal",
    "Halima Musa",
    "David Udo",
    "Ada Okafor",
    "Femi Ade",
    "Zainab Ali",
  ].map((name, i) => ({
    ...person("pro" + i, name),
    skill: services[i],
    bio: [
      "Deep cleans, move-ins and weekly home care. I bring my own supplies.",
      "I fix leaky taps, clear drains and fit new bathroom fixtures.",
      "From lighting to sockets, I help keep your home running safely.",
      "Custom shelving, door repairs and furniture assembly.",
      "Plant care, pruning and garden cleanups.",
      "Gentle washing, ironing and folding at your home.",
      "Wi-Fi, computer repairs and home office setup.",
      "Interior walls, doors and touch-ups.",
      "Furniture, fixtures and everyday home fixes.",
      "Maths and science lessons for secondary school students.",
    ][i],
    area: Object.keys(areas)[i % 4],
    avatar: i + 1,
    verified: true,
    rate: [3500, 5000, 4500, 4000, 2500, 2000, 6000, 3800, 3200, 3000][i] * 100,
    stars: [4.98, 4.92, 4.96, 4.89, 4.93][i % 5],
    count: 124 - i * 11,
    years: 3 + (i % 5),
    until: now + 4 * hour,
    flex: i % 2 === 1,
  }));
}
export function record(
  g: Gig,
  status: Status,
  t: number,
  note: string = status,
) {
  g.status = status;
  g.updated = t;
  g.history.push(note + " · " + new Date(t).toISOString());
}
function settle(g: Gig, t: number, transport = true) {
  delete g.extension;
  g.end = t;
  g.labour = g.start ? Math.min(g.cap, cost(g.rate, t - g.start)) : 0;
  g.fare = transport ? g.travel : 0;
  g.refund = g.cap + g.travel - g.labour - g.fare;
  record(g, g.start ? "Completed" : "Cancelled", t);
}
export function recover(jobs: Gig[], t: number) {
  for (const g of jobs) {
    if (["Requested", "Accepted"].includes(g.status) && t >= g.due)
      record(g, "Expired", g.due);
    if (g.status === "Working" && t >= g.due) settle(g, g.due);
  }
}
export function execute(
  people: Person[],
  jobs: Gig[],
  actor: string,
  c: Command,
  t: number,
) {
  const me = people.find((p) => p.id === actor);
  ensure(me);
  const { action: a, data, id } = c;
  if (a === "Profile") {
    const p = z
      .object({
        name: label(55),
        point: z
          .tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)])
          .optional(),
        area: z.enum(Object.keys(areas)),
        bio: label(280),
        skill: z.enum(services),
        years: z.number().int().min(0).max(80),
        radius: z.number().int().min(1).max(100),
        rate: amount,
        travel: amount.min(0),
        flex: z.boolean(),
      })
      .strict()
      .parse(data);
    if (p.point)
      ensure(
        distance(p.point, areas[p.area]) < 40,
        "Choose a district within 40 km of your service area.",
      );
    Object.assign(me, p, {
      point: p.point ? coarse(...p.point) : undefined,
      rate: p.rate * 100,
      travel: p.travel * 100,
    });
    return;
  }
  if (a === "Verify") {
    me.verified = true;
    return;
  }
  if (a === "Offline") {
    me.until = 0;
    return;
  }
  if (a === "Available") {
    ensure(
      me.skill &&
        me.verified &&
        !jobs.some((g) => g.worker === actor && busy(g)),
      "Complete your profile, demo check and any active gig first.",
    );
    me.until = t + 4 * hour;
    return;
  }
  if (a === "Book") {
    const w = people.find((p) => p.id === id);
    ensure(
      w &&
        w !== me &&
        w.verified &&
        w.until > t &&
        !jobs.some(
          (g) =>
            g.worker === id && (busy(g) || (!finished(g) && g.buyer === actor)),
        ),
      "Worker unavailable or already requested.",
    );
    const d = z
      .object({
        task: label(350),
        address: label(160),
        hours: z.number().int().min(1).max(12),
        offer: amount,
        expectedRate: amount,
        expectedTravel: amount.min(0),
      })
      .strict()
      .parse(data);
    ensure(
      w.rate === d.expectedRate * 100 &&
        w.travel === d.expectedTravel * 100 &&
        (w.flex || w.rate === d.offer * 100),
      "Terms changed. Check the listing again.",
    );
    const rate = d.offer * 100;
    const g: Gig = {
      id: crypto.randomUUID(),
      buyer: actor,
      worker: w.id,
      task: d.task,
      address: d.address,
      skill: w.skill,
      flexible: w.flex,
      rate,
      cap: rate * d.hours,
      travel: w.travel,
      status: "Requested",
      created: t,
      updated: t,
      due: t + 1800000,
      history: [],
    };
    record(g, "Requested", t);
    jobs.unshift(g);
    return g;
  }
  const g = jobs.find((j) => j.id === id);
  ensure(g && [g.buyer, g.worker].includes(actor));
  if (
    [
      "Respond",
      "Escalate",
      "Propose refund",
      "Accept resolution",
      "Reject resolution",
      "Close case",
    ].includes(a)
  ) {
    if (!g.caseFile && g.complaint)
      g.caseFile = {
        reason: "Billing",
        openedBy: g.buyer,
        opened: g.end!,
        status: "Open",
        notes: [],
      };
    const f = g.caseFile;
    ensure(
      f &&
        f.status !== "Resolved" &&
        (f.notes.length < 100 ||
          [
            "Close case",
            "Accept resolution",
            "Reject resolution",
            "Escalate",
          ].includes(a)),
    );
    let text = a;
    if (a === "Respond") {
      text = label(600).parse(data);
      if (f.status === "Open") f.status = "In discussion";
    }
    if (a === "Escalate") {
      ensure(f.status !== "Escalated");
      delete f.proposal;
      f.status = "Escalated";
    }
    if (a === "Close case") {
      ensure(actor === f.openedBy);
      delete f.proposal;
      f.credit = 0;
      f.status = "Resolved";
      f.closed = t;
    }
    if (a === "Propose refund") {
      ensure(!f.proposal && f.status !== "Escalated");
      const k = z.number().int().min(0).max(netEarned(g)).parse(data);
      f.proposal = { by: actor, amount: k, id: c.request };
      f.status = "Proposed";
      text = "Proposed refund of " + money(k);
    }
    if (a === "Accept resolution" || a === "Reject resolution") {
      ensure(f.proposal && f.proposal.id === data && f.proposal.by !== actor);
      if (a === "Accept resolution") {
        f.status = "Resolved";
        f.closed = t;
        f.credit = f.proposal.amount;
        text = "Agreed refund of " + money(f.credit);
      } else f.status = "In discussion";
      delete f.proposal;
    }
    f.notes.push({ by: actor, time: t, text });
    record(g, g.status, t, "Case " + f.status);
    return g;
  }
  ensure(actions(g, actor, t).includes(a));
  if (
    g.status === "Requested" &&
    g.offerVersion &&
    ["Accept", "Decline", "Counter"].includes(a)
  )
    ensure(
      z.object({ version: z.string() }).parse(data).version === g.offerVersion,
      "Offer changed. Refresh first.",
    );
  switch (a) {
    case "Counter": {
      const { rate } = z.object({ rate: amount }).parse(data);
      ensure(g.history.length < 25);
      g.cap = (g.cap / g.rate) * rate * 100;
      g.rate = rate * 100;
      g.offerBy = actor;
      g.offerVersion = c.request;
      g.due = t + 1800000;
      record(g, "Requested", t, "Counteroffer " + money(g.rate) + "/hr");
      break;
    }
    case "Accept": {
      const worker = people.find((p) => p.id === g.worker)!;
      ensure(
        worker.verified && !jobs.some((j) => j.worker === g.worker && busy(j)),
      );
      worker.until = 0;
      g.due = t + 900000;
      record(g, "Accepted", t);
      break;
    }
    case "Decline":
      record(g, "Declined", t);
      break;
    case "Fund":
      ensure(data === undefined);
      record(g, "Funded", t);
      break;
    case "Depart":
      record(g, "Travelling", t);
      break;
    case "Arrive":
      record(g, "Arrived", t);
      break;
    case "Request start":
      record(g, "Ready", t);
      break;
    case "Confirm start":
      g.start = t;
      g.due = t + (g.cap / g.rate) * hour;
      record(g, "Working", t);
      break;
    case "Extend":
      g.extension = { id: c.request, by: actor, amount: g.rate };
      record(g, g.status, t, "Extension requested");
      break;
    case "Accept extension":
    case "Reject extension":
    case "Cancel extension":
      ensure(g.extension && g.extension.id === data);
      if (a === "Accept extension") {
        g.cap += g.extension.amount;
        g.due += hour;
        g.walletUsed = (g.walletUsed || 0) + g.extension.amount;
      }
      delete g.extension;
      record(g, g.status, t, a);
      break;
    case "Finish":
      settle(g, t);
      break;
    case "Cancel":
      if (["Accepted", "Requested"].includes(g.status))
        record(g, "Cancelled", t);
      else settle(g, t, actor === g.buyer && g.status !== "Funded");
      break;
    case "Dispute":
      const issue =
        typeof data === "string"
          ? { reason: "Billing", details: data }
          : z
              .object({
                reason: z.enum(["Billing", "Travel", "Quality", "Other"]),
                details: label(500),
              })
              .parse(data);
      g.complaint = label(500).parse(issue.details);
      g.caseFile = {
        reason: issue.reason,
        openedBy: actor,
        status: "Open",
        opened: t,
        notes: [],
      };
      record(g, g.status, t, "Dispute opened");
      break;
    case "Review": {
      const review = z
        .object({
          rating: z.number().int().min(1).max(5),
          feedback: label(240),
        })
        .parse(data);
      Object.assign(g, review);
      const w = people.find((p) => p.id === g.worker)!;
      w.stars = (w.stars * w.count + review.rating) / (w.count + 1);
      w.count++;
      record(g, g.status, t, "Reviewed");
      break;
    }
    case "Withdraw":
      g.fee = commission(netEarned(g));
      record(g, g.status, t, "Simulated payout");
      break;
  }
  return g;
}
