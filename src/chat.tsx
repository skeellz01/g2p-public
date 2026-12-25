import { usePending } from "./pending";
import { ConversationSkeleton } from "./placeholders";
import { EmptyChat, Find, Heading } from "./shared";
import Image from "next/image";
import { Fragment, useState, useRef, useEffect, useEffectEvent } from "react";
import {
  ArrowLeft,
  CheckCheck,
  ImagePlus,
  SendHorizontal,
  ShieldCheck,
  X,
} from "lucide-react";
import { Face } from "./art";
import { Gig, View, Post, onHold } from "./model";
import { dateTime, relative } from "./updates";
import { Send } from "./client";

async function shrink(file: File) {
  if (
    file.size > 6_000_000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Choose a JPEG, PNG or WebP under 6 MB.");
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 720 / Math.max(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  for (const quality of [0.8, 0.58, 0.35]) {
    const result = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (result.length < 160000) return result;
  }
  throw Error("Please choose a smaller image.");
}
function partner(g: Gig, v: View) {
  return v.people.find(
    (p) => p.id === (g.buyer === v.me ? g.worker : g.buyer),
  )!;
}
export function Inbox({
  v,
  id,
  select,
  send,
  jump,
  refresh,
  evidence,
}: {
  v: View;
  id: string;
  select: (id: string) => void;
  send: Send;
  jump: (id: string) => void;
  refresh: () => void;
  evidence: boolean;
}) {
  const [q, search] = useState("");
  const sorted = [...v.jobs].sort(
    (a, b) => (b.chat?.sent || b.updated) - (a.chat?.sent || a.updated),
  );
  const matches = sorted.filter((j) =>
    [partner(j, v).name, j.task, j.skill]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const g = sorted.find((x) => x.id === id);
  return (
    <>
      <Heading
        title="Messages"
        detail="Conversations with your customers and professionals."
      >
        {" "}
        <label>
          <input
            type="checkbox"
            checked={v.prefs.previews}
            onChange={() => send("Previews", undefined, !v.prefs.previews)}
          />
          Show previews
        </label>
      </Heading>
      <div className={"conversation " + (g ? "opened" : "")}>
        <aside>
          <Find value={q} set={search} placeholder="Search conversations" />
          <div className="inboxLabel">
            Bookings <span>{matches.length}</span>
          </div>
          {!sorted.length && (
            <div className="empty">Your first booking will appear here.</div>
          )}
          {matches.map((j) => {
            const p = partner(j, v);
            return (
              <button
                className="threadRow"
                key={j.id}
                onClick={() => select(j.id)}
                aria-pressed={j.id === id}
              >
                <Face n={p.avatar} />
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {j.skill} · {relative(j.chat?.sent || j.updated, v.now)}
                  </small>
                  <span>{j.chat?.last || j.task}</span>
                </span>
                {!!j.chat?.unread && <b className="count">{j.chat.unread}</b>}
              </button>
            );
          })}
          {sorted.length > 0 && !matches.length && (
            <p className="empty">No conversations found</p>
          )}
        </aside>
        {g ? (
          <Thread
            key={g.id}
            g={g}
            v={v}
            send={send}
            back={() => select("")}
            jump={() => jump(id)}
            refresh={refresh}
            evidence={evidence}
          />
        ) : (
          <EmptyChat />
        )}
      </div>
    </>
  );
}
const dayStamp = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const hourStamp = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});
function Thread({
  v,
  g,
  send,
  jump,
  back,
  refresh,
  evidence,
}: {
  v: View;
  g: Gig;
  send: Send;
  jump: () => void;
  back: () => void;
  refresh: () => void;
  evidence: boolean;
}) {
  const pending = usePending();
  const p = partner(g, v),
    muted = v.prefs.muted.includes(g.id),
    ownBlock = v.prefs.blocked.includes(p.id);
  const [posts, show] = useState<Post[]>([]),
    [read, receipt] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [photo, attach] = useState(""),
    [body, text] = useState(""),
    [tools, settings] = useState(false),
    [blocked, block] = useState(!!g.chat?.blocked),
    [proof, mark] = useState(evidence),
    [ready, loaded] = useState(false),
    [paused, pause] = useState(false);
  const after = useRef(0),
    seen = useRef(0),
    log = useRef<HTMLDivElement>(null),
    writing = useRef(false),
    retry = useRef(""),
    active = useRef(true),
    last = useRef(0);
  const sync = useEffectEvent(() => fetchPosts());
  async function fetchPosts(write = false) {
    if (document.hidden || (!write && writing.current)) return;
    if (write) {
      if (writing.current || (!body.trim() && !photo)) return;
      writing.current = true;
      wait(true);
      retry.current ||= crypto.randomUUID();
    }
    const cursor = after.current;
    try {
      const response = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-g2p": "1" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          as: v.me,
          demoOnly: v.demo,
          request: write ? retry.current : crypto.randomUUID(),
          id: g.id,
          action: write ? "Post" : "Thread",
          data: {
            after: cursor,
            seen: cursor === seen.current ? 0 : cursor,
            ...(write
              ? {
                  body,
                  photo: photo || undefined,
                  category: proof ? "evidence" : "message",
                }
              : {}),
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (!active.current) return;
      const incoming: Post[] = result.posts;
      seen.current = Math.max(seen.current, cursor);
      block(result.blocked);
      receipt((n) => Math.max(n, result.read));
      loaded(true);
      if (write) {
        retry.current = "";
        text("");
        attach("");
        warn("");
      } else if (!retry.current) warn("");
      const fresh = incoming.filter((x) => x.seq > after.current);
      if (fresh.length) {
        after.current = fresh.at(-1)!.seq;
        const el = log.current;
        const follow =
          write ||
          !cursor ||
          !el ||
          el.scrollHeight - el.scrollTop - el.clientHeight < 100;
        show((curr) => curr.concat(fresh));
        if (follow)
          requestAnimationFrame(() => {
            if (log.current) log.current.scrollTop = log.current.scrollHeight;
          });
      }
      if (cursor && g.chat?.unread) refresh();
      if (write) {
        new BroadcastChannelSafe().notify();
        refresh();
      }
    } catch (err) {
      if (active.current)
        warn((err as Error).message || "Connection lost. Retrying…");
    } finally {
      if (write) {
        writing.current = false;
        wait(false);
      }
    }
  }
  useEffect(() => {
    active.current = true;
    last.current = Date.now();
    const resume = () => {
      const stale = Date.now() - last.current > 120000;
      last.current = Date.now();
      pause(false);
      if (stale) void sync();
    };
    const check = () => {
      if (Date.now() - last.current > 120000) {
        pause(true);
        return;
      }
      if (!document.hidden) void sync();
    };
    const wake = () => {
      if (!document.hidden) {
        last.current = Date.now();
        pause(false);
        check();
      }
    };
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("g2p-change")
        : null;
    if (channel) channel.onmessage = check;
    const timer = setInterval(check, 2500);
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    document.addEventListener("visibilitychange", wake);
    void sync();
    return () => {
      active.current = false;
      clearInterval(timer);
      channel?.close();
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return (
    <section className="thread">
      <div className="row chatHead">
        <button aria-label="Back to conversations" onClick={back}>
          <ArrowLeft size={18} />
        </button>
        <Face n={p.avatar} />
        <div className="grow">
          <strong>{p.name}</strong>
          <small>
            {paused ? "Paused · tap to resume" : g.skill + " · " + g.status}
          </small>
        </div>
        <button className="outline" onClick={jump}>
          Gig
        </button>
        <button
          className="outline"
          aria-label="Safety and preferences"
          aria-expanded={tools}
          onClick={() => settings(!tools)}
        >
          <ShieldCheck size={18} />
        </button>
      </div>
      {tools && (
        <div className="safety">
          <div className="buttons">
            <button
              className="outline"
              aria-busy={pending(muted ? "Unmute" : "Mute", g.id)}
              disabled={pending(muted ? "Unmute" : "Mute", g.id)}
              onClick={() => send(muted ? "Unmute" : "Mute", g.id)}
            >
              {muted ? "Unmute" : "Mute"} chat
            </button>
            <button
              className="outline"
              aria-busy={pending(ownBlock ? "Unblock" : "Block", p.id)}
              disabled={pending(ownBlock ? "Unblock" : "Block", p.id)}
              onClick={() => send(ownBlock ? "Unblock" : "Block", p.id)}
            >
              {ownBlock ? "Unblock" : "Block"} contact
            </button>
          </div>
          <small>
            Blocking stops messages and new bookings. Existing work and payments
            remain accessible.
          </small>
          {v.reports.some((r) => r.subject === p.id) ? (
            <p>Private safety report recorded. No live monitoring.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(
                  "Report",
                  p.id,
                  new FormData(e.currentTarget).get("reason"),
                );
              }}
            >
              <textarea
                required
                name="reason"
                minLength={4}
                maxLength={600}
                placeholder="Private report · demo only, no emergency response"
              />
              <button className="outline">Submit safety report</button>
            </form>
          )}
        </div>
      )}
      <div className="messages" role="log" ref={log}>
        <div className="threadTitle">{g.task}</div>
        {!ready && !error && <ConversationSkeleton />}
        {!posts.length && ready && (
          <div className="hello">
            <Face n={p.avatar} />
            <h3>Chat with {p.name}</h3>
            <p>
              Ask about the booking or share a photo. Keep bank details out of
              chat.
            </p>
          </div>
        )}
        {posts.map((m, index) => (
          <Fragment key={m.seq}>
            {(!index ||
              dayStamp.format(posts[index - 1].sent) !==
                dayStamp.format(m.sent)) && (
              <div className="dayLabel">
                {dayStamp.format(m.sent) === dayStamp.format(v.now)
                  ? "Today"
                  : dayStamp.format(m.sent)}
              </div>
            )}
            <div className={"bubble " + (m.author === v.me ? "mine" : "")}>
              {m.category === "evidence" && <b>Dispute evidence</b>}
              {m.photo && (
                <a
                  download={"attachment-" + m.seq + ".jpg"}
                  href={"data:image/jpeg;base64," + m.photo}
                >
                  <Image
                    unoptimized
                    width={720}
                    height={540}
                    alt="Shared attachment"
                    src={"data:image/jpeg;base64," + m.photo}
                  />
                </a>
              )}
              <p>{m.body}</p>
              <small>
                <time title={dateTime(m.sent)}>{hourStamp.format(m.sent)}</time>
                {m.author === v.me &&
                  (m.seq <= read ? (
                    <>
                      <CheckCheck size={14} /> Read
                    </>
                  ) : (
                    " · Sent"
                  ))}
              </small>
            </div>
          </Fragment>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {blocked ? (
        <p className="empty">
          Messaging blocked. You can still view the conversation.
        </p>
      ) : (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            void fetchPosts(true);
          }}
        >
          {onHold(g) && (
            <label>
              <input
                type="checkbox"
                checked={proof}
                onChange={() => mark(!proof)}
              />
              Share as dispute evidence · visible to both participants
            </label>
          )}
          {photo && (
            <button
              type="button"
              onClick={() => {
                attach("");
                retry.current = "";
              }}
            >
              Photo attached · Remove <X size={14} />
            </button>
          )}
          <div className="row">
            <label className="attach" title="Attach image">
              <ImagePlus />
              <input
                type="file"
                aria-label="Attach image"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    wait(true);
                    attach(await shrink(f));
                    retry.current = "";
                  } catch (e) {
                    warn((e as Error).message);
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
            <input
              aria-label="Message"
              placeholder="Write a message…"
              maxLength={1200}
              value={body}
              disabled={busy}
              onChange={(e) => {
                retry.current = "";
                text(e.target.value);
              }}
            />
            <button
              className="primary"
              aria-label="Send message"
              aria-busy={busy}
              disabled={busy || (!body.trim() && !photo)}
            >
              <SendHorizontal size={19} />
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
class BroadcastChannelSafe {
  notify() {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("g2p-change");
    channel.postMessage("refresh");
    channel.close();
  }
}
