import { usePending } from "./pending";
import { coarse, Point } from "./locations";
import { useState, useRef, type ReactNode } from "react";
import { areas, money, Person, services } from "./model";
import { Face } from "./art";
import { Lines } from "./shared";
import { Send, call } from "./client";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Minus,
  Plus,
  Star,
  UserRound,
  LocateFixed,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";

function Banner({ children }: { children: ReactNode }) {
  return (
    <aside className="formBanner">
      <Lines />
      <div className="formBrand">
        <span>✳</span>g2p
      </div>
      {children}
    </aside>
  );
}
function Field({
  label,
  children,
  icon,
}: {
  label: string;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <label>
      {label}
      <span className="fieldIcon">
        {icon}
        {children}
      </span>
    </label>
  );
}

export function Account({
  demo,
  logout,
}: {
  demo: boolean;
  logout: () => void;
}) {
  const pending = usePending();
  const reset = new URLSearchParams(location.search).get("token");
  const [mode, set] = useState(reset ? "Reset" : "Login"),
    [note, msg] = useState(""),
    [error, warn] = useState(""),
    [visible, reveal] = useState(false),
    [busy, wait] = useState(false),
    [email, remember] = useState("");
  const login = mode === "Login",
    register = mode === "Register",
    forgot = mode === "Forgot";
  function change(next: string) {
    set(next);
    msg("");
    warn("");
    reveal(false);
  }
  return (
    <div className="formLayout accountLayout">
      <Banner>
        <div className="authIntro">
          <h3>
            Gig to <em>Pay.</em>
          </h3>
          <p>
            Book local help or put your skills to work, all from one account.
          </p>
        </div>
      </Banner>
      {!demo ? (
        <section className="formBody">
          <h2 id="formTitle">My account</h2>
          <p>
            Your email is verified. Manage your service and availability in
            Work.
          </p>
          <button
            className="primary"
            aria-busy={pending("Logout")}
            onClick={logout}
          >
            Sign out
          </button>
        </section>
      ) : (
        <form
          className="formBody"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            wait(true);
            warn("");
            msg("");
            try {
              const res = await call({ ...fields, reset, action: mode });
              if (res.notice) {
                change("Login");
                msg(
                  register
                    ? "Check your inbox to verify your email before signing in."
                    : res.notice,
                );
                history.replaceState(null, "", "/");
              } else location.reload();
            } catch (err) {
              warn((err as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <div>
            <h2 id="formTitle">
              {login
                ? "Sign in"
                : register
                  ? "Create account"
                  : forgot
                    ? "Recover password"
                    : "Reset password"}
            </h2>
            <p>
              {login
                ? "Welcome back. Pick up where you left off."
                : register
                  ? "Join the marketplace to book gigs or offer a service."
                  : forgot
                    ? "We’ll send a reset link to your email."
                    : "Choose a new password for your account."}
            </p>
          </div>
          {note && (
            <div className="notice" role="status">
              <CheckCircle2 size={18} />
              {note}
            </div>
          )}
          {register && (
            <Field label="Name" icon={<UserRound />}>
              <input
                required
                minLength={2}
                maxLength={55}
                name="name"
                autoComplete="name"
                placeholder="Your full name"
              />
            </Field>
          )}
          {mode !== "Reset" && (
            <Field label="Email" icon={<Mail />}>
              <input
                type="email"
                autoComplete="email"
                name="email"
                required
                maxLength={180}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => remember(e.target.value)}
              />
            </Field>
          )}
          {!forgot && (
            <div className="passwordField">
              <Field
                label={mode === "Reset" ? "New password" : "Password"}
                icon={<LockKeyhole />}
              >
                <input
                  key={mode}
                  type={visible ? "text" : "password"}
                  required
                  minLength={10}
                  maxLength={128}
                  name="password"
                  autoComplete={login ? "current-password" : "new-password"}
                  placeholder={
                    login ? "Enter your password" : "At least 10 characters"
                  }
                />
              </Field>
              <button
                className="showPass"
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
              {login && (
                <button
                  type="button"
                  className="forgotLink"
                  disabled={busy}
                  onClick={() => change("Forgot")}
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}
          {error && <div role="alert">{error}</div>}
          <button className="primary" aria-busy={busy} disabled={busy}>
            {login
              ? "Sign in"
              : forgot
                ? "Email reset link"
                : register
                  ? "Create account"
                  : "Save new password"}
            <ArrowRight size={17} />
          </button>
          <div className="joinLink">
            {login ? "New to g2p?" : register ? "Already a member?" : ""}
            <button
              type="button"
              disabled={busy}
              onClick={() => change(login ? "Register" : "Login")}
            >
              {login ? "Create account" : "Back to sign in"}
            </button>
          </div>
          <div className="demoNote">
            <small>Payments and ID checks are simulated.</small>
            <button
              type="button"
              disabled={busy}
              aria-busy={pending("Logout")}
              onClick={logout}
            >
              <RotateCcw size={13} />
              Start a fresh demo
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Identity({ p }: { p: Person }) {
  return (
    <div className="formPerson">
      <Face n={p.avatar} />
      <div>
        <h3>{p.name}</h3>
        <p>
          {p.skill} · {p.area}
        </p>
      </div>
    </div>
  );
}

export function Book({ p, send }: { p: Person; send: Send }) {
  const booking = usePending()("Book", p.id);
  const [hours, setHours] = useState(1),
    [offer, setOffer] = useState(p.rate / 100);
  const valid =
    Number.isInteger(hours) &&
    hours > 0 &&
    hours <= 12 &&
    Number.isInteger(offer) &&
    offer >= 100 &&
    offer <= 1000000;
  const labour = offer * 100 * hours;
  return (
    <form
      className="formLayout bookingLayout"
      onSubmit={(e) => {
        e.preventDefault();
        send("Book", p.id, {
          ...Object.fromEntries(new FormData(e.currentTarget)),
          hours,
          offer,
          expectedRate: p.rate / 100,
          expectedTravel: p.travel / 100,
        });
      }}
    >
      <Banner>
        <Identity p={p} />
        <div className="formRating">
          <Star size={15} fill="currentColor" />
          {p.count
            ? p.stars.toFixed(1) +
              " (" +
              p.count +
              (p.count === 1 ? " review)" : " reviews)")
            : "New here"}
          <span>·</span>
          {p.years} {p.years === 1 ? "year" : "years"} of experience
        </div>
        <p className="profileBio">{p.bio}</p>
        <div className="formTrust">
          <ShieldCheck size={16} />
          {p.verified ? "Demo check passed" : "Unchecked"} · {p.radius} km
          coverage
        </div>
      </Banner>
      <div className="formBody">
        <div>
          <h2 id="formTitle">Request a gig</h2>
          <p>You’ll fund the booking after {p.name.split(" ")[0]} accepts.</p>
        </div>
        <label>
          What needs doing?
          <textarea
            required
            name="task"
            minLength={2}
            maxLength={350}
            placeholder="Describe the job and any special equipment"
          />
        </label>
        <div>
          <Field label="Service address" icon={<MapPin />}>
            <input
              required
              minLength={2}
              name="address"
              maxLength={160}
              placeholder="Use a fictional address for the demo"
            />
          </Field>
          <small>Shared with {p.name.split(" ")[0]} only after funding.</small>
        </div>
        <div className="pair">
          <div className="stepField">
            <label htmlFor="maxHours">Maximum hours</label>
            <div className="hourPicker">
              <button
                type="button"
                aria-label="Remove an hour"
                disabled={hours <= 1}
                onClick={() => setHours(hours - 1)}
              >
                <Minus size={16} />
              </button>
              <input
                id="maxHours"
                type="number"
                min="1"
                max="12"
                required
                inputMode="numeric"
                value={hours || ""}
                onChange={(e) => setHours(+e.target.value)}
              />
              <button
                type="button"
                aria-label="Add an hour"
                disabled={hours >= 12}
                onClick={() => setHours(hours + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          <Field
            label={p.flex ? "Offer per hour" : "Hourly rate"}
            icon={<b>₦</b>}
          >
            <input
              type="number"
              min="100"
              max="1000000"
              required
              inputMode="numeric"
              readOnly={!p.flex}
              value={offer || ""}
              onChange={(e) => setOffer(+e.target.value)}
            />
          </Field>
        </div>
        <div className="quote">
          <div>
            Labour limit<b>{valid ? money(labour) : "—"}</b>
          </div>
          <div>
            Travel fee<b>{money(p.travel)}</b>
          </div>
          <small>
            Unused time is refunded. If you cancel after departure, you pay the
            travel fee.
          </small>
        </div>
        <div className="commitBar">
          <div aria-live="polite">
            <small>Maximum total</small>
            <strong>{valid ? money(labour + p.travel) : "—"}</strong>
          </div>
          <button className="primary" disabled={booking} aria-busy={booking}>
            Send request
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </form>
  );
}

export function Profile({ p, send }: { p: Person; send: Send }) {
  const saving = usePending()("Profile");
  const [point, position] = useState<Point | undefined>(p.point),
    [notice, msg] = useState(""),
    [locating, locate] = useState(false);
  const [draft, update] = useState({
    ...p,
    skill: p.skill || services[0],
    area: p.area || Object.keys(areas)[0],
  });
  const locationAttempt = useRef(0);
  function district() {
    locationAttempt.current++;
    position(undefined);
    msg("");
    locate(false);
  }
  function pin() {
    if (point) return district();
    if (!navigator.geolocation) return msg("Location unavailable.");
    const attempt = ++locationAttempt.current;
    locate(true);
    msg("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (attempt !== locationAttempt.current) return;
        position(coarse(coords.latitude, coords.longitude));
        locate(false);
      },
      () => {
        if (attempt !== locationAttempt.current) return;
        locate(false);
        msg("Location unavailable. Using the district centre.");
      },
      { timeout: 8000 },
    );
  }
  return (
    <form
      className="formLayout profileLayout"
      onChange={(e) => {
        const d = Object.fromEntries(new FormData(e.currentTarget));
        update({
          ...p,
          name: String(d.name) || "Your name",
          skill: String(d.skill),
          area: String(d.area),
          bio: String(d.bio),
          rate: +d.rate * 100,
          travel: +d.travel * 100,
        });
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.currentTarget));
        send("Profile", undefined, {
          ...d,
          point,
          years: +d.years,
          rate: +d.rate,
          travel: +d.travel,
          radius: +d.radius,
          flex: !!d.flex,
        });
      }}
    >
      <Banner>
        <div className="previewTitle">Listing preview</div>
        <Identity p={draft} />
        <p className="profileBio">{draft.bio}</p>
        <div className="livePrice">
          <b>{money(draft.rate)}/hr</b> · {money(draft.travel)} travel
        </div>
      </Banner>
      <div className="formBody">
        <div>
          <h2 id="formTitle">{p.skill ? "Edit profile" : "Create profile"}</h2>
          <p>Customers see these details when you’re online.</p>
        </div>
        <label>
          Display name
          <input
            required
            minLength={2}
            maxLength={55}
            name="name"
            autoComplete="name"
            defaultValue={p.name}
          />
        </label>
        <div className="pair">
          <label>
            Service
            <select name="skill" defaultValue={draft.skill}>
              {services.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            District
            <select onChange={district} name="area" defaultValue={draft.area}>
              {Object.keys(areas).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="servicePoint">
          <button
            className="locate"
            aria-busy={locating}
            type="button"
            disabled={locating}
            onClick={pin}
          >
            <LocateFixed size={16} />
            {point ? "Use district centre" : "Use approximate location"}
          </button>
          <small role="status">
            {notice ||
              (point
                ? "Your public service pin is rounded to roughly 1 km."
                : "Your public pin is at the district centre.")}
          </small>
        </div>
        <label>
          About your work
          <textarea
            name="bio"
            required
            minLength={2}
            maxLength={280}
            defaultValue={p.bio}
            placeholder="Describe your experience and what you provide."
          />
        </label>
        <div className="pair">
          {Object.entries({
            rate: ["Hourly rate (₦)", p.rate / 100, 100, 1000000],
            travel: ["Travel fee (₦)", p.travel / 100, 0, 1000000],
            years: ["Years of experience", p.years, 0, 80],
            radius: ["Coverage (km)", p.radius, 1, 100],
          }).map(([k, [title, value, min, max]]) => (
            <label key={k}>
              {title}
              <input
                name={k}
                type="number"
                inputMode="numeric"
                required
                min={min}
                max={max}
                defaultValue={value}
              />
            </label>
          ))}
        </div>
        <div className="commitBar">
          <label className="flexRate">
            <input type="checkbox" name="flex" defaultChecked={p.flex} />
            Accept rate offers
          </label>
          <button
            className="primary"
            aria-busy={saving}
            disabled={locating || saving}
          >
            <Check size={17} />
            Save profile
          </button>
        </div>
      </div>
    </form>
  );
}
