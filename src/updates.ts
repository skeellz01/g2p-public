import { netEarned, Gig, View, money } from "./model";
export const dateTime = (t: number) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(t);
export function relative(t: number, now: number) {
  const m = Math.floor((now - t) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return m + " min ago";
  if (m < 1440) return Math.floor(m / 60) + " hr ago";
  if (m < 10080) return Math.floor(m / 1440) + "d ago";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(t);
}
export function eventText(row: string, g: Gig, buyer: boolean, name: string) {
  const [event, stamp] = row.split(" · ");
  const service = g.skill.toLowerCase();
  const amount = money((g.labour || 0) + (g.fare || 0));
  const messages: Record<string, [string, string]> = {
    Requested: buyer
      ? ["Request sent", name + " received your " + service + " request."]
      : [
          "New " + service + " request",
          name + " wants to hire you for " + money(g.rate) + " per hour.",
        ],
    Accepted: buyer
      ? [
          "Request accepted",
          name + " accepted your request. Fund the booking to continue.",
        ]
      : ["Booking accepted", "Waiting for " + name + " to fund the booking."],
    Declined: [
      "Request declined",
      buyer
        ? name + " declined your " + service + " request."
        : "You declined the request from " + name + ".",
    ],
    Funded: [
      "Booking funded",
      money(g.cap + g.travel) + " reserved for " + service + " and travel.",
    ],
    Travelling: buyer
      ? [
          name + " is on the way",
          "Your " + service + " professional has set off.",
        ]
      : ["Trip started", name + " knows you’re on the way."],
    Arrived: buyer
      ? [name + " has arrived", "Meet your " + service + " professional."]
      : ["Arrival recorded", name + " received your arrival update."],
    Ready: buyer
      ? [
          "Start confirmation needed",
          name + " is ready. Confirm to start billing.",
        ]
      : ["Start requested", "Waiting for " + name + " to confirm."],
    Working: [
      "Work started",
      "The timer started at " + money(g.rate) + " per hour.",
    ],
    Completed: [
      g.skill + " completed",
      name +
        " · " +
        amount +
        (buyer ? " total" : " gross earnings") +
        (buyer && g.refund ? " · " + money(g.refund) + " refunded" : ""),
    ],
    Cancelled: [
      "Booking cancelled",
      g.skill +
        " with " +
        name +
        (g.fare ? " · " + money(g.fare) + " travel fee" : "."),
    ],
    Expired: [
      "Booking expired",
      "The " + service + " request with " + name + " timed out.",
    ],
    Reviewed: [
      buyer ? "Review submitted" : "New review",
      buyer
        ? "You rated " + name + " " + g.rating + " out of 5."
        : name + " rated your work " + g.rating + " out of 5.",
    ],
    "Case Open": ["Dispute opened", "A new response is available."],
    "Case In discussion": [
      "Dispute updated",
      "Read the latest response on your " + service + " gig.",
    ],
    "Case Proposed": [
      "Refund proposed",
      "Review the proposed settlement for " + service + ".",
    ],
    "Case Escalated": ["Dispute escalated", "The payment remains on hold."],
    "Case Resolved": [
      "Dispute closed",
      "Agreed refund · " + money(g.caseFile?.credit || 0),
    ],
    "Extension requested": [
      "Extra hour requested",
      "Review the updated spending limit.",
    ],
    "Accept extension": ["Time extended", "An extra hour has been funded."],
    "Dispute opened": [
      "Dispute opened",
      "Payout for this " + service + " job is on hold.",
    ],
    "Simulated payout": [
      "Demo payout complete",
      money(netEarned(g) - (g.fee || 0)) + " after fees.",
    ],
  };
  const [title, detail] =
    messages[event] ||
    (event.startsWith("Counteroffer")
      ? [event, "New hourly terms for " + service + "."]
      : ["Booking updated", g.skill + " with " + name]);
  return { event, title, detail, time: Date.parse(stamp) };
}
export function updates(v: View, now: number) {
  const items = v.jobs.flatMap((g) => {
    const buyer = g.buyer === v.me;
    const other = v.people.find((p) => p.id === (buyer ? g.worker : g.buyer))!;
    // Keep the full audit trail in the gig. The inbox shows the latest meaningful change per booking.
    const rows = g.history.map((h) => eventText(h, g, buyer, other.name));
    const last = rows
      .filter(
        (r) => !(buyer && ["Reviewed", "Simulated payout"].includes(r.event)),
      )
      .at(-1);
    const events = last ? [{ ...last, id: g.id, avatar: other.avatar }] : [];
    if (
      g.chat?.unread &&
      g.chat.sent &&
      !g.chat.blocked &&
      !v.prefs.muted.includes(g.id)
    )
      events.push({
        event: "Message",
        title:
          other.name +
          " sent " +
          (g.chat.unread === 1 ? "a message" : g.chat.unread + " messages"),
        detail: v.prefs.previews
          ? g.chat.last || g.skill
          : g.skill + " · Open conversation",
        id: "chat:" + g.id,
        avatar: other.avatar,
        time: g.chat.sent,
      });
    return events;
  });
  const until = v.people.find((p) => p.id === v.me)?.until;
  if (until && until <= now)
    items.push({
      event: "Expired",
      title: "You’re offline",
      detail: "Your four-hour window ended. Go online to receive requests.",
      time: until,
      id: "",
      avatar: 0,
    });
  return items.sort((a, b) => b.time - a.time);
}
