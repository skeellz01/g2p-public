import dynamic from "next/dynamic";
import { Map as MapIcon, List, ChevronRight } from "lucide-react";
import { locationFor, district, Point } from "./locations";
const Districts = dynamic(() => import("./districts"), {
  ssr: false,
  loading: () => <div className="mapArea empty">Loading map…</div>,
});
import { useState } from "react";
import {
  MapPin,
  Star,
  ArrowUpRight,
  Search,
  BrushCleaning,
  Wrench,
  Zap,
  Hammer,
  Flower2,
  Shirt,
  Laptop,
  PaintRoller,
  Drill,
  BookOpen,
  SlidersHorizontal,
  LocateFixed,
  LayoutGrid,
} from "lucide-react";
import { areas, distance, money, Person, services, View } from "./model";
import { Face } from "./art";
const icons = [
  BrushCleaning,
  Wrench,
  Zap,
  Hammer,
  Flower2,
  Shirt,
  Laptop,
  PaintRoller,
  Drill,
  BookOpen,
];
export default function Discover({
  v,
  now,
  open,
}: {
  v: View;
  now: number;
  open: (p: Person) => void;
}) {
  const me = v.people.find((p) => p.id === v.me)!;
  const [query, q] = useState(""),
    [area, loc] = useState(me.area),
    [category, cat] = useState(""),
    [radius, range] = useState(20),
    [max, price] = useState(1000000),
    [filters, toggle] = useState(false),
    [note, msg] = useState(""),
    [online, only] = useState(true),
    [limit, more] = useState(8);
  const [map, view] = useState(true);
  const [gps, fix] = useState<Point>();
  const center = gps ?? district(area);
  const matches = v.people
    .filter(
      (p) =>
        p.skill &&
        p.id !== v.me &&
        (!online || p.until > now) &&
        (!category || category === p.skill) &&
        p.rate <= 100 * max &&
        [p.name, p.skill, p.bio]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .map((p) => ({
      ...p,
      pos: locationFor(p, v.demo),
      km: distance(center, locationFor(p, v.demo)),
    }))
    .filter((p) => p.km <= Math.min(p.radius, radius))
    .sort(
      (a, b) =>
        Number(b.until > now) - Number(a.until > now) ||
        a.km - b.km ||
        a.id.localeCompare(b.id),
    );
  function locate() {
    if (!navigator.geolocation) return msg("Select a district manually.");
    msg("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const d = (k: string) =>
          distance([coords.latitude, coords.longitude], areas[k]);
        const nearest = Object.keys(areas).sort((a, b) => d(a) - d(b))[0];
        if (d(nearest) > 40)
          return msg("Outside coverage. Pick a district to explore.");
        loc(nearest);
        fix([coords.latitude, coords.longitude]);
        msg("");
      },
      () => msg("Location unavailable. Choose a district."),
      { timeout: 8000 },
    );
  }
  return (
    <>
      <section className="intro">
        <div>
          <h1>
            Good help, <em>right nearby.</em>
          </h1>
          <p>Find local professionals and book by the hour.</p>
        </div>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            document
              .getElementById("results")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <Search />
          <input
            aria-label="Search services"
            placeholder="Search local services"
            value={query}
            onChange={(e) => {
              q(e.target.value);
              cat("");
            }}
            type="search"
          />
          <button>Search</button>
        </form>
      </section>
      <div className="categories">
        {["", ...services].map((s, i) => {
          const Icon = i ? icons[i - 1] : LayoutGrid;
          return (
            <button
              aria-pressed={category === s}
              key={s}
              onClick={() => {
                cat(s);
                q("");
              }}
            >
              <Icon size={18} />
              {s || "All services"}
            </button>
          );
        })}
      </div>
      <div className="sectionTitle" id="results">
        <h2>
          {online ? "Available nearby" : "Local professionals"}{" "}
          <span>{matches.length}</span>
        </h2>
        <div className="row">
          <label className="place">
            <MapPin size={17} />
            <select
              aria-label="District"
              value={area}
              onChange={(e) => {
                fix(undefined);
                loc(e.target.value);
                msg("");
              }}
            >
              {Object.keys(areas).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <button
            className="outline gps"
            aria-label={gps ? "Use district centre" : "Use my location"}
            title={gps ? "Use district centre" : "Use my location"}
            aria-pressed={!!gps}
            onClick={() => (gps ? fix(undefined) : locate())}
          >
            <LocateFixed size={18} />
            <span>{gps ? "Using GPS" : "Use my location"}</span>
          </button>
          <div className="viewmode">
            <button aria-pressed={map} onClick={() => view(true)}>
              <MapIcon size={16} />
              Map
            </button>
            <button aria-pressed={!map} onClick={() => view(false)}>
              <List size={16} />
              List
            </button>
          </div>
          <button
            className="outline"
            aria-label="Filters"
            aria-pressed={filters}
            onClick={() => toggle(!filters)}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>
      </div>
      {note && (
        <div role="status" className="box">
          {note}
        </div>
      )}
      {filters && (
        <div className="buttons box">
          <label>
            Within
            <select value={radius} onChange={(e) => range(+e.target.value)}>
              {[2, 5, 10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} km
                </option>
              ))}
            </select>
          </label>
          <label>
            Max hourly rate
            <select value={max} onChange={(e) => price(+e.target.value)}>
              {[2000, 3000, 4000, 5000, 1000000].map((n) => (
                <option key={n} value={n}>
                  {n === 1000000 ? "Any" : money(n * 100)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={online}
              onChange={(e) => only(e.target.checked)}
            />
            Available only
          </label>
        </div>
      )}
      <div className={map ? "nearby" : "listOnly"}>
        {map && (
          <Districts
            key={area + String(!!gps)}
            area={area}
            center={center}
            items={matches}
            gps={!!gps}
            open={open}
            now={now}
          />
        )}
        <div className="catalogue">
          {map ? (
            <div className="compact">
              {matches.map((p) => (
                <button
                  className="listing"
                  key={p.id}
                  disabled={p.until <= now}
                  aria-label={"View " + p.name}
                  onClick={() => open(p)}
                >
                  <div className="avatar">
                    <Face n={p.avatar} />
                    {p.until > now && <i />}
                  </div>
                  <div className="who">
                    <strong>{p.name}</strong>
                    <span>
                      {p.skill} · {p.km.toFixed(1)} km
                    </span>
                    <small>
                      <Star size={14} fill="#ffbc38" stroke="#b7780d" />
                      {p.count
                        ? p.stars.toFixed(2) + " (" + p.count + ")"
                        : "New"}
                    </small>
                  </div>
                  <div className="rate">
                    <b>{money(p.rate)}</b>
                    <small>{p.until > now ? "per hour" : "Offline"}</small>
                  </div>
                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
          ) : (
            <div className="cards">
              {matches.slice(0, limit).map((p) => (
                <article key={p.id}>
                  <div className="row">
                    <div className="avatar">
                      <Face n={p.avatar} />
                      {p.until > now && <i />}
                    </div>
                    <div>
                      <h3>{p.name}</h3>
                      <p>{p.skill}</p>
                    </div>
                  </div>
                  <div className="meta">
                    <Star fill="#ffbe32" stroke="#aa6a00" size={16} />
                    {p.count ? (
                      <>
                        {p.stars.toFixed(2)} <small>({p.count})</small>
                      </>
                    ) : (
                      "New"
                    )}
                    <span>·</span>
                    <MapPin size={15} />
                    {p.km < 1 ? "Same area" : p.km.toFixed(1) + " km"}
                  </div>
                  <div className="bottom">
                    <div>
                      <strong>{money(p.rate)}</strong> / hr
                    </div>
                    <button
                      disabled={p.until <= now}
                      aria-label={"View " + p.name}
                      onClick={() => open(p)}
                    >
                      {p.until > now ? (
                        <>
                          View
                          <ArrowUpRight size={16} />
                        </>
                      ) : (
                        "Offline"
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {!matches.length && (
            <p className="box">
              {!v.demo && !v.people.some((p) => p.id !== v.me && p.skill)
                ? "No other members have listed a service yet. Try the interactive demo for a sample booking."
                : "No matches here. Try another district, service or price range."}
            </p>
          )}
          {!map && matches.length > limit && (
            <button className="outline more" onClick={() => more(limit + 8)}>
              Show more
            </button>
          )}
        </div>
      </div>
    </>
  );
}
