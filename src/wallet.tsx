import { usePending } from "./pending";
import { Heading, Lines } from "./shared";
import { Download, Plus, ChevronRight, Banknote } from "lucide-react";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  WalletCards,
  LockKeyhole,
  Hourglass,
} from "lucide-react";
import {
  balances,
  commission,
  money,
  netEarned,
  View,
  hour,
  onHold,
} from "./model";
import { Send } from "./client";
import { dateTime } from "./updates";
export function Wallet({
  v,
  now,
  send,
  jump,
}: {
  v: View;
  now: number;
  send: Send;
  jump: (id: string) => void;
}) {
  const pending = usePending();
  const funds = balances(v.jobs, v.me, v.cash, now);
  const [form, set] = useState(""),
    [filter, choose] = useState("All");
  const ledger = v.cash.map((c) => ({
    title:
      c.kind === "Deposit"
        ? "Wallet top-up"
        : c.kind === "Earnings"
          ? "Earnings withdrawal"
          : "Wallet withdrawal",
    time: c.created,
    amount: c.kind === "Deposit" ? c.kobo : -(c.kobo - c.fee),
    detail: c.status + (c.fee ? " · " + money(c.fee) + " fee" : ""),
    gig: c.gig,
    reference: c.request,
  }));
  const jobs = v.jobs.filter((g) =>
    g.history.some((h) => h.startsWith("Funded")),
  );
  for (const g of jobs) {
    const entry = (
      title: string,
      amount: number,
      time: number,
      detail: string,
    ) =>
      ledger.push({ title, time, amount, detail, gig: g.id, reference: g.id });
    if (g.buyer === v.me) {
      const time = Date.parse(
        g.history.find((h) => h.startsWith("Funded"))!.split(" · ")[1],
      );
      const extensions = g.history.filter((h) =>
        h.startsWith("Accept extension"),
      );
      for (const h of extensions)
        entry(
          "Additional hour",
          -g.rate,
          Date.parse(h.split(" · ")[1]),
          g.skill + " · Wallet",
        );
      const cap = g.cap + g.travel - extensions.length * g.rate;
      const used = (g.walletUsed || 0) - extensions.length * g.rate;
      entry(
        g.skill + " reservation",
        -cap,
        time,
        money(used) + " wallet · " + money(cap - used) + " demo checkout",
      );
      if (g.refund) entry("Unused funds returned", g.refund, g.end!, g.skill);
      if (g.caseFile?.credit)
        entry("Dispute refund", g.caseFile.credit, g.caseFile.closed!, g.skill);
    } else if (g.end) {
      entry(
        g.skill + " earnings",
        (g.labour || 0) + (g.fare || 0),
        g.end,
        onHold(g)
          ? "Disputed"
          : g.fee !== undefined
            ? "Paid out"
            : now < g.end + 48 * hour
              ? "48-hour hold"
              : "Released",
      );
      if (g.caseFile?.credit)
        entry("Agreed refund", -g.caseFile.credit, g.caseFile.closed!, g.skill);
    }
  }
  const rows = ledger
    .sort((a, b) => b.time - a.time)
    .filter(
      (r) =>
        filter === "All" ||
        (filter === "Credits" ? r.amount > 0 : r.amount < 0),
    );
  return (
    <>
      <Heading
        title="Wallet"
        detail="Demo funds only. No money leaves this app."
      >
        {" "}
        <a
          className="outline export"
          download="g2p-statement.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              [
                "Date (UTC),Activity,Amount (kobo),Details,Reference",
                ...rows.map((r) =>
                  [
                    new Date(r.time).toISOString(),
                    r.title,
                    r.amount,
                    r.detail,
                    r.reference,
                  ]
                    .map(
                      (value) =>
                        '"' + String(value).replaceAll('"', '""') + '"',
                    )
                    .join(","),
                ),
              ].join("\n"),
            )
          }
        >
          <Download size={16} /> Download statement
        </a>
      </Heading>
      <section className="balanceGrid">
        <div className="balance">
          <Lines />
          <WalletCards />
          <p>Available to spend</p>
          <h2>{money(funds.available)}</h2>
          <div className="buttons">
            <button aria-busy={pending("Top up")} onClick={() => set("Top up")}>
              <Plus size={16} />
              Top up
            </button>
            <button
              disabled={!funds.available}
              aria-busy={pending("Cash out")}
              onClick={() => set("Cash out")}
            >
              <ArrowUpRight size={16} />
              Cash out
            </button>
          </div>
        </div>
        <div className="funds">
          <div>
            <LockKeyhole />
            <small>Reserved for gigs</small>
            <strong>{money(funds.reserved)}</strong>
          </div>
          <div>
            <Hourglass />
            <small>Earnings on hold</small>
            <strong>{money(funds.held)}</strong>
          </div>
          <div>
            <ArrowDownLeft />
            <small>Ready to withdraw</small>
            <strong>{money(funds.earnings)}</strong>
          </div>
          <div>
            <ArrowUpRight />
            <small>Queued withdrawals</small>
            <strong>{money(funds.pending)}</strong>
          </div>
        </div>
      </section>
      {form && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            send(
              form,
              undefined,
              Math.round(
                Number(new FormData(e.currentTarget).get("amount")) * 100,
              ),
            );
            set("");
          }}
        >
          <label>
            {form} amount in naira
            <input
              name="amount"
              type="number"
              min=".01"
              step=".01"
              max={
                form === "Top up"
                  ? 1000000
                  : Math.min(1000000, funds.available / 100)
              }
              required
            />
          </label>
          <small>Demo wallet funds carry no withdrawal fee.</small>
          <div className="buttons">
            <button className="primary">Confirm {form.toLowerCase()}</button>
            <button type="button" onClick={() => set("")}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {v.cash
        .filter((c) => c.status === "Queued")
        .map((c) => (
          <section key={c.request} className="panel">
            <h3>Confirm simulated withdrawal</h3>
            <p>
              {money(c.kobo)} gross · {money(c.fee)} fee ·{" "}
              {money(c.kobo - c.fee)} net
            </p>
            <small>Destination · Demo bank account •••• 0000</small>
            <div className="buttons">
              <button
                className="primary"
                aria-busy={pending("Confirm payout", c.request)}
                disabled={pending("Confirm payout", c.request)}
                onClick={() => send("Confirm payout", c.request)}
              >
                Confirm payout
              </button>
              <button
                className="outline"
                aria-busy={pending("Cancel payout", c.request)}
                disabled={pending("Cancel payout", c.request)}
                onClick={() => send("Cancel payout", c.request)}
              >
                Cancel payout
              </button>
            </div>
          </section>
        ))}
      <div className="financeGrid">
        <section className="panel">
          <div className="row">
            <h3 className="grow">Transactions</h3>
            <select
              aria-label="Statement filter"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              {["All", "Credits", "Debits"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          {!rows.length && (
            <p className="empty">Your transaction history will appear here.</p>
          )}
          {rows.map((r, i) => (
            <div className="tx paymentRow" key={i}>
              <span className={r.amount > 0 ? "incoming" : "outgoing"}>
                {r.amount > 0 ? (
                  <ArrowDownLeft size={18} />
                ) : (
                  <ArrowUpRight size={18} />
                )}
              </span>
              <div>
                <b>{r.title}</b>
                <small>{dateTime(r.time)}</small>

                {r.gig && (
                  <button onClick={() => jump(r.gig!)}>
                    View gig <ChevronRight size={13} />
                  </button>
                )}
              </div>
              <div className="txAmount">
                <b className={r.amount > 0 ? "creditValue" : ""}>
                  {r.amount > 0 ? "+" : "−"}
                  {money(Math.abs(r.amount))}
                </b>
                <small>{r.detail}</small>
              </div>
            </div>
          ))}
        </section>
        <section className="panel">
          <h3 className="row">
            <Banknote size={21} />
            Worker payouts
          </h3>
          <p>
            Withdraw after the 48-hour dispute window. A 12% fee applies to
            labour and travel earnings.
          </p>
          {funds.eligible.map((g) => (
            <div key={g.id} className="tx">
              <div>
                <b>
                  {g.skill} · {money(netEarned(g))}
                </b>
                <small>
                  Net {money(netEarned(g) - commission(netEarned(g)))}
                </small>
              </div>
              <button
                className="primary"
                aria-busy={pending("Withdraw", g.id)}
                disabled={pending("Withdraw", g.id)}
                onClick={() => send("Withdraw", g.id)}
              >
                Withdraw
              </button>
            </div>
          ))}
          {jobs
            .filter(
              (g) =>
                g.worker === v.me &&
                g.end &&
                netEarned(g) > 0 &&
                (onHold(g) || now < g.end + 48 * hour),
            )
            .map((g) => (
              <div className="tx" key={g.id}>
                <div>
                  {g.skill} · {money(netEarned(g))}
                  <small>
                    {onHold(g)
                      ? "On hold for dispute"
                      : "Releases " + dateTime(g.end! + 48 * hour)}
                  </small>
                </div>
                <button onClick={() => jump(g.id)}>View</button>
              </div>
            ))}
          <div className="statLine">
            Paid out to date <strong>{money(funds.paid)}</strong>
          </div>
        </section>
      </div>
    </>
  );
}
