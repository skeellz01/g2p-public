import { usePending } from "./pending";
import { CasePanel } from "./cases";
import { balances, netEarned, onHold, commission } from "./model";
import {
  MessageCircle,
  MapPin,
  Clock3,
  Star,
  ArrowLeftRight,
} from "lucide-react";
import { dateTime, eventText } from "./updates";
import { useState } from "react";
import { actions, cost, Gig, money, View, hour } from "./model";
import { Send } from "./client";
import { Face } from "./art";
export function clock(ms: number) {
  return new Date(Math.max(0, ms)).toISOString().slice(11, 19);
}
export function Job({
  g,
  v,
  now,
  send,
  switchTo,
  chat,
  wallet,
}: {
  g: Gig;
  v: View;
  now: number;
  send: Send;
  switchTo: (id: string) => void;
  chat: (evidence?: boolean) => void;
  wallet: () => void;
}) {
  const pending = usePending();
  const [form, set] = useState("");
  const buyer = g.buyer === v.me,
    other = v.people.find((p) => p.id === (buyer ? g.worker : g.buyer))!;
  const elapsed = g.start
    ? Math.max(0, Math.min(g.end || now, g.due) - g.start)
    : 0;
  const total = netEarned(g);
  const credit = balances(v.jobs, v.me, v.cash, now).available;
  const queued = v.cash.some((c) => c.gig === g.id && c.status === "Queued");
  return (
    <article className="job" id={"gig-" + g.id} tabIndex={-1}>
      <div className="row bookingHead">
        <div className="grow">
          <small>
            {g.skill} ·{" "}
            {new Date(g.updated).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </small>
          <h3>{g.task}</h3>
        </div>
        <b className="tag" data-status={g.status}>
          {g.status === "Ready" ? "Confirm start" : g.status}
        </b>
      </div>
      <div className="byline location">
        <MapPin size={15} />
        {g.address}
      </div>
      <div className="row parties">
        <Face n={other.avatar} />
        <div className="grow">
          <strong>{other.name}</strong>
          <small>
            {buyer ? "Professional" : "Customer"} · {money(g.rate)}/hr
          </small>
        </div>
        <button
          className="outline"
          aria-label={"Message " + other.name}
          onClick={() => chat()}
        >
          <MessageCircle size={16} />
          Message{!!g.chat?.unread && <b className="count">{g.chat.unread}</b>}
        </button>
      </div>
      {g.start && !g.end && (
        <div className="timer">
          {clock(elapsed)} · {money(cost(g.rate, elapsed))} labour
        </div>
      )}
      {g.end ? (
        <div className="receipt">
          <div className="fees">
            <div>
              <small>Labour</small>
              <b>{money(g.labour!)}</b>
            </div>
            <div>
              <small>Travel</small>
              <b>{money(g.fare!)}</b>
            </div>
            <div>
              <small>Refunded</small>
              <b>{money(g.refund! + (g.caseFile?.credit || 0))}</b>
            </div>
            <div>
              <small>Total</small>
              <b>{money(total)}</b>
            </div>
          </div>
          {g.start && (
            <small className="byline">
              <Clock3 size={14} />
              {[
                Math.floor(elapsed / 3600000) + "h",
                (Math.floor(elapsed / 60000) % 60) + "m",
                (Math.floor(elapsed / 1000) % 60) + "s",
              ]
                .filter((unit) => !unit.startsWith("0"))
                .join(" ") || "Less than a second"}{" "}
              worked
            </small>
          )}
          {!buyer && total > 0 && (
            <p>
              {g.fee !== undefined
                ? "Paid out " +
                  money(total - g.fee) +
                  " after " +
                  money(g.fee) +
                  " fee"
                : onHold(g)
                  ? "Payout on hold"
                  : queued
                    ? "Withdrawal queued"
                    : now >= g.end + 48 * hour
                      ? "Ready to withdraw"
                      : "Gross earnings · 48h hold, then 12% withdrawal fee"}
            </p>
          )}
        </div>
      ) : (
        <p>
          Limit {money(g.cap + g.travel)} including {money(g.travel)} travel
        </p>
      )}
      {["Requested", "Accepted"].includes(g.status) && (
        <small>Expires in {clock(g.due - now)}</small>
      )}
      {g.status === "Working" && (
        <small>
          Auto-stop in {clock(g.due - now)}. Either person can finish.
        </small>
      )}
      {buyer && ["Travelling", "Arrived", "Ready"].includes(g.status) && (
        <p>Cancellation now costs {money(g.travel)} travel.</p>
      )}
      {g.complaint && (
        <CasePanel g={g} v={v} send={send} chat={() => chat(onHold(g))} />
      )}
      {buyer && g.status === "Accepted" && (
        <small>
          Wallet {money(Math.min(credit, g.cap + g.travel))} · Demo checkout{" "}
          {money(Math.max(0, g.cap + g.travel - credit))}
        </small>
      )}
      {g.offerVersion && g.status === "Requested" && (
        <p>
          Counteroffer · {money(g.rate)}/hr ·{" "}
          {g.offerBy === v.me ? "Awaiting a reply" : "Your response needed"}
        </p>
      )}
      {g.status === "Working" && (
        <small>
          {g.extension ? "Extra hour requested" : "Extend by one hour"} ·{" "}
          {money(g.rate)} from the customer’s wallet on mutual approval.
        </small>
      )}
      {queued && (
        <button className="outline" onClick={wallet}>
          Review pending payout
        </button>
      )}
      {g.rating && (
        <div className="reviewLine">
          <span aria-label={g.rating + " out of 5"}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={15}
                fill={i <= g.rating! ? "#efaa31" : "none"}
                stroke={i <= g.rating! ? "#efaa31" : "#adbbb5"}
              />
            ))}
          </span>
          <p>{g.feedback}</p>
        </div>
      )}
      {g.end && !g.complaint && now < g.end + 48 * hour && (
        <small>Disputes accepted for 48 hours from settlement.</small>
      )}
      <details>
        <summary>Booking timeline</summary>
        {g.history.map((h, i) => {
          const e = eventText(h, g, buyer, other.name);
          return (
            <div className="event" key={i}>
              <b>{e.title}</b>
              <time>{dateTime(e.time)}</time>
            </div>
          );
        })}
      </details>
      <div className="buttons">
        {actions(g, v.me, now)
          .filter((a) => a !== "Withdraw" || !queued)
          .map((a) => (
            <button
              key={a}
              aria-busy={pending(a, g.id)}
              disabled={pending(a, g.id)}
              className={
                ["Decline", "Cancel", "Dispute"].includes(a)
                  ? "outline"
                  : "primary"
              }
              onClick={() =>
                [
                  "Review",
                  "Dispute",
                  "Cancel",
                  "Withdraw",
                  "Counter",
                  "Extend",
                ].includes(a)
                  ? set(a)
                  : send(
                      a,
                      g.id,
                      a.endsWith("extension")
                        ? g.extension?.id
                        : g.status === "Requested" && g.offerVersion
                          ? { version: g.offerVersion }
                          : undefined,
                    )
              }
            >
              {a === "Fund" ? "Fund " + money(g.cap + g.travel) + " · demo" : a}
            </button>
          ))}
      </div>
      {form && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            send(
              form,
              g.id,
              form === "Review"
                ? { rating: Number(d.get("rating")), feedback: d.get("text") }
                : form === "Dispute"
                  ? { details: d.get("text"), reason: d.get("reason") }
                  : form === "Counter"
                    ? { rate: Number(d.get("rate")), version: g.offerVersion }
                    : undefined,
            );
            set("");
          }}
        >
          {form === "Counter" && (
            <label>
              New hourly rate (₦)
              <input
                name="rate"
                type="number"
                required
                min="100"
                max="1000000"
                defaultValue={g.rate / 100}
              />
            </label>
          )}
          {form === "Dispute" && (
            <label>
              Reason
              <select name="reason">
                {["Billing", "Travel", "Quality", "Other"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {form === "Withdraw" && (
            <p>
              Queue {money(total - commission(total))} after a{" "}
              {money(commission(total))} fee. Confirm or cancel in Wallet.
            </p>
          )}
          {form === "Extend" && (
            <p>
              Add one hour for {money(g.rate)}? Once both parties agree, the
              customer’s wallet will be debited.
            </p>
          )}
          {form === "Review" && (
            <label>
              Stars
              <select name="rating">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          {["Review", "Dispute"].includes(form) && (
            <label>
              {form === "Review" ? "Your feedback" : "Reason and details"}
              <textarea
                required
                name="text"
                minLength={2}
                maxLength={form === "Review" ? 240 : 500}
              />
            </label>
          )}
          <button className="primary">Confirm {form.toLowerCase()}</button>
          <button type="button" onClick={() => set("")}>
            Go back
          </button>
        </form>
      )}
      {v.demo && (
        <button className="switch" onClick={() => switchTo(other.id)}>
          <ArrowLeftRight size={14} />
          Switch to {buyer ? "worker" : "customer"} →
        </button>
      )}
    </article>
  );
}
