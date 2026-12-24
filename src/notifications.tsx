import { useState, useRef, useEffect } from "react";
import { Bell, CheckCheck, ChevronRight, X, Clock3 } from "lucide-react";
import { Face } from "./art";
import { updates, dateTime, relative } from "./updates";
import type { View } from "./model";
export function Notifications({
  v,
  now,
  jump,
}: {
  v: View;
  now: number;
  jump: (id: string) => void;
}) {
  const [open, show] = useState(false),
    [unreadOnly, filter] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    bell = useRef<HTMLButtonElement>(null);
  const key = "g2p-read-" + v.me;
  const [seen, set] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const list = updates(v, now).map((item) => ({
    ...item,
    key: item.id + item.event + item.time,
  }));
  const fresh = list.filter((i) => !seen.includes(i.key));
  function mark(keys: string[]) {
    const next = Array.from(new Set([...keys, ...seen])).slice(0, 300);
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  useEffect(() => {
    if (!open) return;
    function close(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) show(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        show(false);
        bell.current?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const visible = unreadOnly ? fresh : list;
  return (
    <div
      className="inbox"
      ref={root}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          show(false);
      }}
    >
      <button
        className="bell"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => show(!open)}
        ref={bell}
      >
        <Bell size={20} />
        {fresh.length > 0 && <i />}
      </button>
      {open && (
        <section aria-label="Notifications" className="dropdown">
          <div className="row">
            <h2>Notifications</h2>
            {fresh.length > 0 && <b>{fresh.length}</b>}
            <button
              aria-label="Close notifications"
              onClick={() => {
                show(false);
                bell.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          </div>
          <div className="row tabs">
            <button aria-pressed={!unreadOnly} onClick={() => filter(false)}>
              All
            </button>
            <button aria-pressed={unreadOnly} onClick={() => filter(true)}>
              Unread
            </button>
            <button
              disabled={!fresh.length}
              onClick={() => mark(fresh.map((i) => i.key))}
            >
              <CheckCheck size={16} />
              Mark all as read
            </button>
          </div>
          {!visible.length && (
            <p className="empty">
              {unreadOnly
                ? "You’re all caught up."
                : "New gig updates will appear here."}
            </p>
          )}
          {visible.map((i) => (
            <button
              className="update"
              key={i.key}
              onClick={() => {
                mark([i.key]);
                show(false);
                jump(i.id);
              }}
            >
              {i.id ? <Face n={i.avatar} /> : <Clock3 />}
              <span>
                <strong>{i.title}</strong>
                <span>{i.detail}</span>
                <time
                  title={dateTime(i.time)}
                  dateTime={new Date(i.time).toISOString()}
                >
                  {relative(i.time, now)}
                </time>
              </span>
              {!seen.includes(i.key) ? (
                <i aria-label="Unread" />
              ) : (
                <ChevronRight size={16} />
              )}
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
