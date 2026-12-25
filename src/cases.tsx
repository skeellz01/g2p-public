import { usePending } from "./pending";
import { useState } from "react";
import { Gig, View, money, onHold, netEarned } from "./model";
import { Send } from "./client";
import { dateTime } from "./updates";
export function CasePanel({
  g,
  v,
  send,
  chat,
}: {
  g: Gig;
  v: View;
  send: Send;
  chat: () => void;
}) {
  const pending = usePending();
  const [form, set] = useState("");
  const f = g.caseFile;
  const who = (id: string) =>
    id === v.me ? "You" : v.people.find((p) => p.id === id)?.name;
  const proposal = f?.proposal;
  return (
    <section className="caseFile">
      <div className="row">
        <strong className="grow">{f?.reason || "Billing"} dispute</strong>
        <b className="tag">{f?.status || "Open"}</b>
      </div>
      <p>{g.complaint}</p>
      <small>
        #{g.id.slice(0, 8)} · {who(f?.openedBy || g.buyer)} ·{" "}
        {dateTime(f?.opened || g.end!)}
      </small>
      {f?.notes.map((n, i) => (
        <div className="note" key={i}>
          <small>
            {who(n.by)} · {dateTime(n.time)}
          </small>
          <p>{n.text}</p>
        </div>
      ))}
      {!onHold(g) ? (
        <p>
          Closed · {money(f?.credit || 0)} credited to the customer’s wallet.
        </p>
      ) : (
        <>
          <p>
            Withdrawal is paused. Both people can see responses and evidence.
          </p>
          {f?.status === "Escalated" && (
            <p>Escalation recorded. No staffed review in this demo.</p>
          )}
          {proposal && (
            <div className="box">
              <strong>Proposed refund · {money(proposal.amount)}</strong>
              {proposal.by === v.me ? (
                <p>Waiting for the other participant.</p>
              ) : (
                <div className="buttons">
                  <button
                    className="primary"
                    aria-busy={pending("Accept resolution", g.id)}
                    disabled={pending("Accept resolution", g.id)}
                    onClick={() => send("Accept resolution", g.id, proposal.id)}
                  >
                    Accept resolution
                  </button>
                  <button
                    className="outline"
                    aria-busy={pending("Reject resolution", g.id)}
                    disabled={pending("Reject resolution", g.id)}
                    onClick={() => send("Reject resolution", g.id, proposal.id)}
                  >
                    Reject resolution
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="buttons">
            {[
              "Respond",
              ...(!proposal && f?.status !== "Escalated"
                ? ["Propose refund"]
                : []),
              ...(f?.status !== "Escalated" ? ["Escalate"] : []),
              ...((f?.openedBy || g.buyer) === v.me ? ["Close case"] : []),
            ].map((a) => (
              <button
                className="outline"
                key={a}
                aria-busy={pending(a, g.id)}
                onClick={() => set(a)}
              >
                {a}
              </button>
            ))}
          </div>
          {form && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const value = new FormData(e.currentTarget).get("value");
                send(
                  form,
                  g.id,
                  form === "Respond"
                    ? value
                    : form === "Propose refund"
                      ? Math.round(Number(value) * 100)
                      : undefined,
                );
                set("");
              }}
            >
              {form === "Respond" ? (
                <label>
                  Response
                  <textarea
                    name="value"
                    required
                    minLength={2}
                    maxLength={600}
                  />
                </label>
              ) : form === "Propose refund" ? (
                <label>
                  Refund in naira · up to {money(netEarned(g))}
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    max={netEarned(g) / 100}
                    name="value"
                  />
                </label>
              ) : (
                <p>
                  {form === "Close case"
                    ? "Close without a refund? This cannot be reopened."
                    : "Record an escalation and suspend settlement? No human review in this demo."}
                </p>
              )}
              <button className="primary">Confirm {form.toLowerCase()}</button>
              <button type="button" onClick={() => set("")}>
                Go back
              </button>
            </form>
          )}
        </>
      )}
      <button className="outline" onClick={chat}>
        {onHold(g) ? "Share evidence in chat" : "View conversation"}
      </button>
    </section>
  );
}
