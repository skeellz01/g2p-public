import type { ReactNode } from "react";
import { Search, MessagesSquare } from "lucide-react";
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
