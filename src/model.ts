export const brand = { name: "g2p", meaning: "Gig to Pay" };
export const services = [
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Gardening",
  "Laundry",
  "Tech support",
  "Painting",
  "Repairs",
  "Tutoring",
];
export const areas: Record<string, number[]> = {
  "Lekki Phase 1": [6.447, 3.472],
  "Victoria Island": [6.43, 3.422],
  Ikoyi: [6.455, 3.435],
  Oniru: [6.43, 3.45],
  Ajah: [6.469, 3.565],
  Yaba: [6.51, 3.38],
  Ikeja: [6.6, 3.35],
  Surulere: [6.5, 3.35],
  Abuja: [9.07, 7.49],
  Ibadan: [7.38, 3.94],
};
export function distance([a, b]: number[], [x, y]: number[]) {
  const r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a - x) * r) / 2) ** 2 +
          Math.cos(a * r) * Math.cos(x * r) * Math.sin(((b - y) * r) / 2) ** 2,
      ),
    )
  );
}
export const money = (k: number) =>
  "₦" + (k / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 });
export type Person = {
  id: string;
  name: string;
  area: string;
  point?: [number, number];
  bio: string;
  skill: string;
  rate: number;
  travel: number;
  until: number;
  radius: number;
  verified: boolean;
  years: number;
  avatar: number;
  stars: number;
  count: number;
  flex: boolean;
};
export type Status =
  | "Requested"
  | "Accepted"
  | "Funded"
  | "Travelling"
  | "Arrived"
  | "Ready"
  | "Working"
  | "Completed"
  | "Cancelled"
  | "Expired"
  | "Declined";
export type Gig = {
  id: string;
  buyer: string;
  worker: string;
  task: string;
  address: string;
  skill: string;
  rate: number;
  travel: number;
  cap: number;
  status: Status;
  created: number;
  due: number;
  start?: number;
  end?: number;
  labour?: number;
  refund?: number;
  fare?: number;
  fee?: number;
  rating?: number;
  feedback?: string;
  complaint?: string;
  caseFile?: CaseFile;
  walletUsed?: number;
  offerBy?: string;
  offerVersion?: string;
  flexible?: boolean;
  extension?: { by: string; amount: number; id: string };
  chat?: Summary;
  history: string[];
  updated: number;
};
export type View = {
  people: Person[];
  jobs: Gig[];
  me: string;
  demo: boolean;
  returnToMember?: boolean;
  now: number;
  expired: boolean;
  cash: Cash[];
  prefs: Settings;
  reports: { subject: string; created: number }[];
};
export const hour = 3600000;
export function cost(rate: number, ms: number) {
  return Number((BigInt(rate) * BigInt(Math.max(0, ms)) + 1800000n) / 3600000n);
}
export const finished = (g: Gig) =>
  ["Cancelled", "Expired", "Completed", "Declined"].includes(g.status);
export const busy = (g: Gig) => !finished(g) && g.status !== "Requested";
export function actions(g: Gig, id: string, now: number) {
  const buyer = g.buyer === id;
  if (!buyer && id !== g.worker) return [];
  const options: string[] = [];
  if (!finished(g) && !g.start) options.push("Cancel");
  if (g.status === "Requested" && (g.offerBy ?? g.buyer) !== id)
    return ["Accept", "Decline", ...(g.flexible ? ["Counter"] : [])];
  if (buyer && g.status === "Accepted") options.unshift("Fund");
  if (!buyer && g.status === "Funded") options.unshift("Depart");
  if (!buyer && g.status === "Travelling") options.unshift("Arrive");
  if (!buyer && g.status === "Arrived") options.unshift("Request start");
  if (buyer && g.status === "Ready") options.unshift("Confirm start");
  if (g.status === "Working") {
    options.push("Finish");
    if (!g.extension && g.cap < 12 * g.rate) options.push("Extend");
    if (g.extension && g.extension.by !== id)
      options.push("Accept extension", "Reject extension");
    if (g.extension?.by === id) options.push("Cancel extension");
  }
  if (g.status === "Completed" && buyer && !g.rating) options.push("Review");
  if (g.end && !g.complaint && now < g.end + 48 * hour) options.push("Dispute");
  if (
    !buyer &&
    g.end &&
    !onHold(g) &&
    now >= g.end + 48 * hour &&
    g.fee === undefined &&
    netEarned(g) > 0
  )
    options.push("Withdraw");
  return options;
}
export type CaseFile = {
  reason: string;
  openedBy: string;
  opened: number;
  status: "Open" | "In discussion" | "Proposed" | "Escalated" | "Resolved";
  proposal?: { by: string; amount: number; id: string };
  credit?: number;
  closed?: number;
  notes: { by: string; time: number; text: string }[];
};
export type Post = {
  seq: number;
  author: string;
  body: string;
  sent: number;
  photo?: string;
  category: "message" | "evidence";
};
export type Summary = {
  unread: number;
  last?: string;
  sent?: number;
  blocked: boolean;
};
export type Cash = {
  request: string;
  kind: "Deposit" | "Withdrawal" | "Earnings";
  gig?: string;
  kobo: number;
  fee: number;
  status: "Queued" | "Paid" | "Cancelled";
  created: number;
};
export type Settings = {
  blocked: string[];
  muted: string[];
  previews: boolean;
};
export const netEarned = (g: Gig) =>
  (g.labour || 0) + (g.fare || 0) - (g.caseFile?.credit || 0);
export const onHold = (g: Gig) =>
  !!g.complaint && g.caseFile?.status !== "Resolved";
export const commission = (k: number) => Number((BigInt(k) * 12n + 50n) / 100n);
export function balances(jobs: Gig[], id: string, cash: Cash[], now: number) {
  let available = 0,
    reserved = 0,
    pending = 0,
    held = 0,
    paid = 0;
  for (const c of cash) {
    if (c.status === "Cancelled") continue;
    if (c.kind === "Deposit") available += c.kobo;
    if (c.kind === "Withdrawal") available -= c.kobo;
    if (c.status === "Queued") pending += c.kobo;
  }
  const eligible: Gig[] = [];
  for (const g of jobs) {
    if (g.buyer === id) {
      available +=
        (g.refund || 0) + (g.caseFile?.credit || 0) - (g.walletUsed || 0);
      if (!g.end && g.history.some((h) => h.startsWith("Funded")))
        reserved += g.cap + g.travel;
    }
    if (g.worker !== id || !g.end) continue;
    const net = netEarned(g);
    if (g.fee !== undefined) paid += net - g.fee;
    else if (onHold(g) || now < g.end + 48 * hour) held += net;
    else if (net && !cash.some((c) => c.gig === g.id && c.status === "Queued"))
      eligible.push(g);
  }
  return {
    available,
    reserved,
    pending,
    held,
    paid,
    eligible,
    earnings: eligible.reduce((sum, g) => sum + netEarned(g), 0),
  };
}
