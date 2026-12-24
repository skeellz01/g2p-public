import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  MapPin,
  Star,
  Power,
  Plus,
  BriefcaseBusiness,
  Search,
  MessagesSquare,
  WalletCards,
  SlidersHorizontal,
  History,
  ShieldCheck,
} from "lucide-react";
import { View, finished, money, balances, netEarned } from "./model";
import { clock, Job } from "./jobs";
import { Send } from "./client";
import { Face } from "./art";
import { eventText, relative } from "./updates";

export function Heading({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <div className="hubHead">
      <div>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      {children}
    </div>
  );
}
export function Lines() {
  return (
    <svg
      className="engrave"
      aria-hidden="true"
      viewBox="0 0 400 220"
      preserveAspectRatio="none"
      fill="none"
    >
      {Array.from({ length: 29 }, (_, i) => (
        <path
          key={i}
          d={`M -10 ${230 + i * 5} C 135 ${265 - i * 9} 232 ${-135 + i * 14} 425 ${36 + i * 6}`}
          stroke="currentColor"
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}
export function Find({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (x: string) => void;
  placeholder: string;
}) {
  return (
    <label className="lookup">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
type Props = { v: View; now: number; send: Send; go: (tab: string) => void };
export function Gigs({
  v,
  now,
  send,
  go,
  chat,
  switchTo,
}: {
  chat: (id: string, e?: boolean) => void;
  switchTo: (id: string) => void;
} & Props) {
  const [filter, choose] = useState("All"),
    [q, search] = useState("");
  const me = v.people.find((p) => p.id === v.me)!;
  const jobs = [...v.jobs].sort((a, b) => b.updated - a.updated);
  const active = jobs.filter((g) => !finished(g));
  const list = jobs.filter((g) => {
    const name = v.people.find(
      (p) => p.id === (g.buyer === v.me ? g.worker : g.buyer),
    )!.name;
    return (
      (filter === "All" ||
        (filter === "Active" ? !finished(g) : finished(g))) &&
      [name, g.skill, g.task]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase())
    );
  });
  const events = jobs
    .flatMap((g) => {
      const buyer = g.buyer === v.me;
      const other = v.people.find(
        (p) => p.id === (buyer ? g.worker : g.buyer),
      )!;
      return g.history.map((h) => ({
        ...eventText(h, g, buyer, other.name),
        partner: other.name,
        id: g.id,
      }));
    })
    .reverse()
    .sort((a, b) => b.time - a.time)
    .slice(0, 4);
  return (
    <>
      <Heading
        title="My gigs"
        detail={me.name + " · " + active.length + " active"}
      >
        <button className="primary" onClick={() => go("Explore")}>
          <Plus size={17} />
          {jobs.length ? "Book a gig" : "Find your first gig"}
        </button>
      </Heading>
      <div className="desk">
        <section className="gigFeed">
          <div className="gigTools">
            <div className="segments">
              {["All", "Active", "Past"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => choose(f)}
                >
                  {f}{" "}
                  <span>
                    {f === "All"
                      ? jobs.length
                      : f === "Active"
                        ? active.length
                        : jobs.length - active.length}
                  </span>
                </button>
              ))}
            </div>
            <Find value={q} set={search} placeholder="Search gigs" />
          </div>
          {list.map((g) => (
            <Job
              key={g.id}
              g={g}
              v={v}
              now={now}
              send={send}
              chat={(e) => chat(g.id, e)}
              wallet={() => go("Wallet")}
              switchTo={switchTo}
            />
          ))}
          {!list.length && (
            <section className="panel blank">
              <BriefcaseBusiness />
              <h3>
                {q
                  ? "No matching gigs"
                  : filter === "Active"
                    ? "No active gigs"
                    : filter === "Past"
                      ? "No past gigs"
                      : "Your bookings will appear here"}
              </h3>
              <p>
                {q
                  ? "Try a different name or service."
                  : "Find a professional in your area to get started."}
              </p>
            </section>
          )}
        </section>
        <aside className="rail">
          <button className="miniBalance" onClick={() => go("Wallet")}>
            <Lines />
            <WalletCards />
            <ArrowUpRight />
            <span>Available to spend</span>
            <strong>
              {money(balances(jobs, v.me, v.cash, now).available)}
            </strong>
          </button>
          <section className="panel pulse">
            <h3>
              <History size={19} /> Recent activity
            </h3>
            {events.map((e, i) => (
              <div className="step" key={i}>
                <Check size={15} />
                <div>
                  <strong>
                    {e.event === "Ready" ? "Start requested" : e.title}
                  </strong>
                  <small>
                    {e.partner} · {relative(e.time, now)}
                  </small>
                </div>
              </div>
            ))}
            {!events.length && <p>Follow booking updates here.</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
export function Work({ v, now, go, send, edit }: Props & { edit: () => void }) {
  const me = v.people.find((p) => p.id === v.me)!;
  const work = v.jobs.filter((g) => g.worker === me.id);
  const done = work.filter((g) => g.status === "Completed");
  const online = me.until > now;
  const ready = me.skill && me.verified;
  const funds = balances(v.jobs, me.id, v.cash, now);
  return (
    <>
      <Heading
        title="Work"
        detail="Manage your service, availability and earnings."
      >
        <button className="outline" onClick={() => go("My gigs")}>
          View requests & receipts <ArrowUpRight size={16} />
        </button>
      </Heading>
      <div className="workGrid">
        <section className="provider">
          <div className="cover">
            <Lines />
            <span className={"liveState " + (online ? "live" : "")}>
              {online ? "Online" : "Offline"}
            </span>
          </div>
          <div className="profileInfo">
            <Face n={me.avatar} />
            <h2>{me.name}</h2>
            {me.skill ? (
              <>
                <div className="byline">
                  {me.skill} <span>·</span>
                  <MapPin size={15} />
                  {me.area}
                </div>
                <p>{me.bio}</p>
                <div className="rates">
                  <div>
                    <small>Hourly rate</small>
                    <b>{money(me.rate)}</b>
                  </div>
                  <div>
                    <small>Travel fee</small>
                    <b>{money(me.travel)}</b>
                  </div>
                  <div>
                    <small>Rating</small>
                    <b>
                      {me.count ? (
                        <>
                          <Star fill="#f9bf49" stroke="none" size={17} />
                          {me.stars.toFixed(1)}
                        </>
                      ) : (
                        "New"
                      )}
                    </b>
                  </div>
                </div>
              </>
            ) : (
              <p>
                Create a service profile so nearby customers can find you and
                book your time.
              </p>
            )}
            <button className={me.skill ? "outline" : "primary"} onClick={edit}>
              {me.skill ? <SlidersHorizontal size={16} /> : <Plus size={17} />}
              {me.skill ? "Edit profile" : "Create profile"}
            </button>
            {me.verified && (
              <small className="byline">
                <ShieldCheck size={16} />
                Demo identity check passed
              </small>
            )}
          </div>
        </section>
        <div className="workContent">
          <section className="panel availability">
            {ready ? (
              <>
                <div className="row">
                  <Power />
                  <h3>Availability</h3>
                </div>
                <p>
                  {online
                    ? "Customers nearby can send you booking requests."
                    : "Go online to appear in local searches for the next four hours."}
                </p>
                <button
                  className="primary"
                  onClick={() => send(online ? "Offline" : "Available")}
                >
                  {online
                    ? "Go offline · " + clock(me.until - now)
                    : "Go online for 4 hours"}
                </button>
              </>
            ) : (
              <>
                <h3>Start taking bookings</h3>
                <p>Complete these steps to appear on the map.</p>
                {["Set up a service", "Check your identity", "Go online"].map(
                  (x, i) => {
                    const complete = [!!me.skill, me.verified, false][i];
                    return (
                      <div key={x} className="setup">
                        <b>{complete ? <Check size={16} /> : i + 1}</b>
                        <strong>{x}</strong>
                        {i === 1 && !complete ? (
                          <button
                            className="outline"
                            onClick={() => send("Verify")}
                          >
                            Simulate identity check
                          </button>
                        ) : (
                          <small>
                            {complete
                              ? "Done"
                              : i === 0
                                ? "Profile"
                                : "4-hour shifts"}
                          </small>
                        )}
                      </div>
                    );
                  },
                )}
              </>
            )}
          </section>
          <section className="panel income">
            <div className="row">
              <WalletCards size={19} /> <h3>Earnings overview</h3>
            </div>
            <div className="numbers">
              <div>
                <small>Gross earnings</small>
                <h2>{money(work.reduce((sum, g) => sum + netEarned(g), 0))}</h2>
              </div>
              <div>
                <small>Completed gigs</small>
                <h2>{done.length}</h2>
              </div>
            </div>
            <div className="statLine">
              On hold<strong>{money(funds.held)}</strong>
            </div>
            <div className="statLine">
              Ready to withdraw<strong>{money(funds.earnings)}</strong>
            </div>
            <div className="statLine">
              Paid out<strong>{money(funds.paid)}</strong>
            </div>
            <button onClick={() => go("Wallet")}>
              Manage payouts <ArrowRight size={16} />
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
export function EmptyChat() {
  return (
    <div className="empty choose">
      <div className="chatArt">
        <MessagesSquare size={62} strokeWidth={1.5} />
        <span>✳</span>
      </div>
      <h2>Your conversations</h2>
      <p>Select a booking to send a message or share a photo.</p>
    </div>
  );
}
