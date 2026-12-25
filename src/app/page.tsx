"use client";
import { useEffect, useRef, useState, useEffectEvent } from "react";
import {
  X,
  MessagesSquare,
  WalletCards,
  UserRound,
  ArrowLeftRight,
  BriefcaseBusiness,
  Compass,
  ClipboardList,
} from "lucide-react";
import { brand, Person, View } from "../model";
import { call, Send } from "../client";
import { Notifications } from "../notifications";
import Discover from "../discover";
import dynamic from "next/dynamic";
import {
  AppSkeleton,
  ExploreSkeleton,
  ScreenSkeleton,
  FormSkeleton,
} from "../placeholders";
import { Pending, type RequestState } from "../pending";
const Gigs = dynamic(() => import("../studio").then((m) => m.Gigs), {
  loading: () => <ScreenSkeleton page="My gigs" />,
});
const Work = dynamic(() => import("../studio").then((m) => m.Work), {
  loading: () => <ScreenSkeleton page="Work" />,
});
const Wallet = dynamic(() => import("../wallet").then((m) => m.Wallet), {
  loading: () => <ScreenSkeleton page="Wallet" />,
});
const Inbox = dynamic(() => import("../chat").then((m) => m.Inbox), {
  loading: () => <ScreenSkeleton page="Messages" />,
});
const Profile = dynamic(() => import("../forms").then((m) => m.Profile), {
  loading: () => <FormSkeleton kind="profile" />,
});
const Book = dynamic(() => import("../forms").then((m) => m.Book), {
  loading: () => <FormSkeleton kind="booking" />,
});
const Account = dynamic(() => import("../forms").then((m) => m.Account), {
  loading: () => <FormSkeleton kind="account" />,
});
export default function Page() {
  const [thread, select] = useState(""),
    [proof, evidence] = useState(false);
  const [v, update] = useState<View>(),
    [tab, show] = useState("Explore"),
    [modal, set] = useState(""),
    [selected, pick] = useState<Person>(),
    [now, tick] = useState(0),
    [error, warn] = useState(""),
    [pending, wait] = useState<RequestState | null>(null),
    [changing, switching] = useState(false),
    [focusId, focus] = useState("");
  const [revision, resetFilters] = useState(0);
  const sample = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null),
    lock = useRef<"refresh" | "action" | null>(null),
    revisionId = useRef(0);
  function go(page: string) {
    show(page);
    focus("");
    if (page !== "Messages") {
      select("");
      evidence(false);
    }
    set("");
    window.scrollTo(0, 0);
  }
  async function run(
    action: string,
    as: string,
    id?: string,
    data?: unknown,
    background = false,
  ) {
    // A foreground action supersedes a background refresh. Serialize writes.
    if (lock.current === "action") return;
    if (background && lock.current) return;
    const requestId = ++revisionId.current;
    lock.current = background ? "refresh" : "action";
    if (action !== "Read") wait({ action, id });
    else if (!v) warn("");
    try {
      const result = await call({
        action,
        as,
        id,
        data,
        demoOnly: sample.current,
      });
      if (requestId !== revisionId.current) return;
      if (result.checkout) {
        location.assign(result.checkout);
        return;
      }
      if (action === "Logout") {
        location.reload();
        return;
      }
      update(result);
      tick(result.now);
      warn("");
      sessionStorage.setItem("actor", result.demo ? as : "buyer");
      if (action !== "Read") {
        set("");
        if (action === "Book") go("My gigs");
        if (action === "Withdraw") go("Wallet");
      }
    } catch (e) {
      if (requestId !== revisionId.current) return;
      if (action === "Read" && v) sample.current = !!v.returnToMember;
      warn((e as Error).message);
    } finally {
      if (requestId === revisionId.current) {
        wait(null);
        switching(false);
        lock.current = null;
      }
    }
  }
  const send: Send = (action, id, data) =>
    run(action, v?.demo ? v.me : "buyer", id, data);
  const refresh = useEffectEvent(() =>
    run(
      "Read",
      sessionStorage.getItem("actor") || "buyer",
      undefined,
      undefined,
      !!v,
    ),
  );
  useEffect(() => {
    const read = () => refresh();
    void read();
    if (location.search.includes("token="))
      queueMicrotask(() => set("Account"));
    // Avoid holding an idle Amplify backend awake for abandoned demo tabs.
    const idleMs = 120_000;
    let lastActivity = performance.now();
    const active = () => {
      lastActivity = performance.now();
    };
    const resume = () => {
      if (document.hidden) return;
      active();
      void read();
    };
    const timer = setInterval(() => {
      if (!document.hidden && performance.now() - lastActivity < idleMs)
        void read();
    }, 25000);
    const events = ["pointerdown", "keydown", "scroll"];
    for (const event of events)
      document.addEventListener(event, active, { passive: true });
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearInterval(timer);
      for (const event of events) document.removeEventListener(event, active);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  useEffect(() => {
    if (!v) return;
    const start = performance.now();
    const timer = setInterval(
      () => tick(v.now + Math.floor(performance.now() - start)),
      1000,
    );
    return () => clearInterval(timer);
  }, [v]);
  useEffect(() => {
    if (modal && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else if (!modal) dialog.current?.close();
  }, [modal, v]);
  useEffect(() => {
    if (error && modal) dialog.current?.scrollTo(0, 0);
  }, [error, modal]);
  const alert = error && (
    <div role="alert">
      {error} <button onClick={() => send("Read")}>Refresh</button>{" "}
      <button onClick={() => send("Logout")}>Sign out</button>
    </div>
  );
  if (!v)
    return alert ? <main className="wrap">{alert}</main> : <AppSkeleton />;
  const me = v.people.find((p) => p.id === v.me)!;

  const unread = v.jobs.reduce(
    (n, g) => n + (v.prefs.muted.includes(g.id) ? 0 : g.chat?.unread || 0),
    0,
  );
  function jump(id: string) {
    if (id.startsWith("chat:")) return openChat(id.slice(5));
    resetFilters((r) => r + 1);
    go(id ? "My gigs" : "Work");
    focus(id);
  }
  function openChat(id: string, withProof = false) {
    select(id);
    evidence(withProof);
    go("Messages");
  }
  function switchMarket(demo: boolean) {
    if (lock.current === "action") return;
    switching(true);
    sample.current = demo;
    go("Explore");
    void run("Read", "buyer");
  }
  function switchTo(id: string) {
    if (lock.current === "action") return;
    switching(true);
    void run("Read", id);
    go("My gigs");
  }
  return (
    <Pending.Provider value={pending}>
      {pending && (
        <div
          className="actionProgress"
          role="status"
          aria-label={pending.action + " in progress"}
        />
      )}
      <header inert={changing}>
        <div className="wrap">
          <button className="logo" onClick={() => go("Explore")}>
            <span>✳</span>
            {brand.name}
          </button>
          <nav>
            {["Explore", "My gigs", "Messages", "Wallet", "Work"].map(
              (s, i) => {
                const Icon = [
                  Compass,
                  ClipboardList,
                  MessagesSquare,
                  WalletCards,
                  BriefcaseBusiness,
                ][i];
                return (
                  <button
                    aria-label={s}
                    key={s}
                    aria-pressed={tab === s}
                    onClick={() => go(s)}
                  >
                    <Icon size={18} />
                    {s}
                    {s === "Messages" && unread > 0 && (
                      <b className="count">{unread}</b>
                    )}
                  </button>
                );
              },
            )}
          </nav>
          <div className="row">
            <Notifications key={v.me} v={v} now={now} jump={jump} />
            {v.returnToMember ? (
              <button
                className="account back"
                onClick={() => switchMarket(false)}
              >
                Back to account
              </button>
            ) : (
              <button className="account" onClick={() => set("Account")}>
                <UserRound size={17} />
                {v.demo ? "Sign in" : me.name}
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="demo" inert={changing}>
          <span>
            {v.demo ? "Interactive demo" : "Sandbox"} · Simulated ID & payments
          </span>
          {!v.demo && (
            <button className="try" onClick={() => switchMarket(true)}>
              Try the interactive demo →
            </button>
          )}
          {v.demo && (
            <label>
              <ArrowLeftRight size={14} />
              <select
                aria-label="Demo role"
                value={me.id}
                onChange={(e) => switchTo(e.target.value)}
              >
                {v.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id === "buyer" ? "Customer" : "Worker"} · {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {!modal && alert}
        {changing ? (
          tab === "Explore" ? (
            <ExploreSkeleton />
          ) : (
            <ScreenSkeleton page={tab} />
          )
        ) : tab === "Explore" ? (
          <Discover
            key={me.id}
            v={v}
            now={now}
            open={(p) => {
              pick(p);
              set("Book");
            }}
          />
        ) : tab === "Messages" ? (
          <Inbox
            v={v}
            id={thread}
            select={(id) => openChat(id)}
            send={send}
            jump={jump}
            refresh={() => void send("Read")}
            evidence={proof}
          />
        ) : tab === "Wallet" ? (
          <Wallet v={v} now={now} send={send} jump={jump} />
        ) : tab === "Work" ? (
          <Work
            v={v}
            now={now}
            go={go}
            send={send}
            edit={() => set("Profile")}
          />
        ) : (
          <Gigs
            focusId={focusId}
            key={me.id + revision}
            v={v}
            now={now}
            send={send}
            chat={openChat}
            go={go}
            switchTo={switchTo}
          />
        )}
        <footer>
          {brand.name} · {brand.meaning} ·{" "}
          {v.demo ? "Fictional profiles and ratings. " : ""}Worker locations are
          approximate.
        </footer>
      </main>
      <dialog
        className="entry"
        aria-labelledby="formTitle"
        ref={dialog}
        onCancel={() => set("")}
      >
        <div className="entryClose">
          <button aria-label="Close" className="close" onClick={() => set("")}>
            <X />
          </button>
        </div>
        {alert}
        {modal === "Account" ? (
          <Account demo={v.demo} logout={() => send("Logout")} />
        ) : modal === "Profile" ? (
          <Profile p={me} send={send} />
        ) : modal === "Book" && selected ? (
          <Book p={selected} send={send} />
        ) : null}
      </dialog>
    </Pending.Provider>
  );
}
