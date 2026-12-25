import dynamic from "next/dynamic";
import {
  Map as MapIcon,
  List,
  ArrowDownUp,
  MapPinned,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  SearchX,
} from "lucide-react";
import { locationFor, district, Point } from "./locations";
import { MapSkeleton } from "./placeholders";
const Districts = dynamic(() => import("./districts"), {
  ssr: false,
  loading: MapSkeleton,
});
import { useState, useRef, useEffect } from "react";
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
import { Lines } from "./shared";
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

function ServiceRail({
  category,
  choose,
}: {
  category: string;
  choose: (s: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, set] = useState([false, false]);
  useEffect(() => {
    const el = track.current!;
    const measure = () =>
      set([
        el.scrollLeft > 2,
        el.scrollWidth - el.scrollLeft - el.clientWidth > 2,
      ]);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure);
    document.fonts.ready.then(measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);
  const slide = (dir: number) =>
    track.current?.scrollBy({
      left: dir * track.current.clientWidth * 0.75,
      behavior: "smooth",
    });
  return (
    <div className="serviceRail">
      {edges[0] && (
        <button
          className="railBack"
          aria-label="Previous services"
          onClick={() => slide(-1)}
        >
          <ChevronLeft size={17} />
        </button>
      )}
      <div ref={track} className="categories" aria-label="Service categories">
        {["", ...services].map((s, i) => {
          const Icon = i ? icons[i - 1] : LayoutGrid;
          return (
            <button
              aria-pressed={category === s}
              key={s}
              onClick={(e) => {
                choose(s);
                e.currentTarget.scrollIntoView({
                  inline: "center",
                  block: "nearest",
                });
              }}
            >
              <span>
                <Icon size={20} />
              </span>
              {s || "All services"}
            </button>
          );
        })}
      </div>
      {edges[1] && (
        <button
          className="railNext"
          aria-label="More services"
          onClick={() => slide(1)}
        >
          <ChevronRight size={17} />
        </button>
      )}
    </div>
  );
}

function WorkerCard({
  p,
  available,
  open,
  focus,
  highlight,
  selected,
}: {
  p: Person & { km: number };
  available: boolean;
  open: () => void;
  focus?: () => void;
  highlight: (id: string) => void;
  selected: boolean;
}) {
  return (
    <article
      className={"proCard" + (selected ? " linked" : "")}
      onMouseEnter={() => highlight(p.id)}
      onMouseLeave={() => highlight("")}
      onFocus={() => highlight(p.id)}
      onBlur={() => highlight("")}
    >
      <div className="proHead">
        <div className="avatar">
          <Face n={p.avatar} />
          {available && <i />}
        </div>
        <div className="proName">
          <h3>{p.name}</h3>
          <span>{p.skill}</span>
        </div>
        <div className="stars">
          <Star size={15} fill="#f5b640" stroke="#f5b640" />
          {p.count ? (
            <>
              {p.stars.toFixed(2)} <small>({p.count})</small>
            </>
          ) : (
            "New"
          )}
        </div>
      </div>
      <div className="proFacts">
        <MapPin size={14} />
        {p.km < 0.1 ? "Same area" : p.km.toFixed(1) + " km"}
        <span>·</span>
        {p.years} {p.years === 1 ? "year" : "years"} exp.
        {!focus && (
          <>
            <span>·</span>
            {p.area}
          </>
        )}
      </div>
      {!focus && <p className="proBio">{p.bio}</p>}
      <div className="proEnd">
        <div>
          <b>{money(p.rate)}</b> / hr
          <small>
            {p.travel ? money(p.travel) + " travel" : "No travel fee"}
            {p.flex ? " · Open to offers" : ""}
          </small>
        </div>
        {focus && (
          <button
            className="showPin"
            title="Find on map"
            aria-label={"Locate " + p.name}
            aria-pressed={selected}
            onClick={focus}
          >
            <MapPinned size={17} />
          </button>
        )}
        <button
          className="viewWorker"
          disabled={!available}
          aria-label={"View " + p.name}
          onClick={open}
        >
          {available ? (
            <>
              View <ArrowUpRight size={16} />
            </>
          ) : (
            "Offline"
          )}
        </button>
      </div>
    </article>
  );
}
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
  const [sort, order] = useState("Nearest"),
    [hover, highlight] = useState(""),
    [picked, pick] = useState<string[]>([]),
    [expanded, expand] = useState(false);
  const [target, focus] = useState<{ id: string }>();
  const request = useRef(0);
  const active =
    Number(radius !== 20) + Number(max !== 1000000) + Number(!online);
  function clear() {
    range(20);
    price(1000000);
    only(true);
    cat("");
    q("");
    pick([]);
    more(8);
  }
  function changeView(show: boolean) {
    view(show);
    expand(false);
    highlight("");
    pick([]);
    focus(undefined);
  }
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
        (sort === "Lowest rate"
          ? a.rate - b.rate
          : sort === "Top rated"
            ? (b.count ? b.stars : 0) - (a.count ? a.stars : 0)
            : 0) ||
        a.km - b.km ||
        a.id.localeCompare(b.id),
    );
  const [locating, locatePending] = useState(false);
  function locate() {
    if (!navigator.geolocation) return msg("Select a district manually.");
    const attempt = ++request.current;
    msg("");
    locatePending(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (attempt !== request.current) return;
        locatePending(false);
        pick([]);
        focus(undefined);
        const d = (k: string) =>
          distance([coords.latitude, coords.longitude], areas[k]);
        const nearest = Object.keys(areas).sort((a, b) => d(a) - d(b))[0];
        if (d(nearest) > 40)
          return msg("Outside coverage. Pick a district to explore.");
        loc(nearest);
        fix([coords.latitude, coords.longitude]);
        msg("");
      },
      () => {
        if (attempt === request.current) {
          locatePending(false);
          msg("Location unavailable. Choose a district.");
        }
      },
      { timeout: 8000 },
    );
  }
  return (
    <>
      <section className="exploreHero">
        <Lines />
        <div className="heroText">
          <h1>
            Good help, <em>right nearby.</em>
          </h1>
          <p>Find local professionals and book by the hour.</p>
        </div>
        <form
          className="serviceSearch"
          onSubmit={(e) => {
            e.preventDefault();
            document
              .getElementById("results")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <Search size={20} />
          <input
            aria-label="Search services"
            placeholder="Search services or people"
            value={query}
            onChange={(e) => {
              q(e.target.value);
              cat("");
              pick([]);
              more(8);
            }}
            type="search"
          />
          <button>
            Search <ArrowUpRight size={17} />
          </button>
        </form>
      </section>
      <ServiceRail
        category={category}
        choose={(s) => {
          cat(s);
          q("");
          pick([]);
          more(8);
        }}
      />
      <div className="exploreTools" id="results">
        <h2>
          {online ? "Available nearby" : "Local professionals"}{" "}
          <span>{matches.length}</span>
        </h2>
        <div className="viewmode">
          <button aria-pressed={map} onClick={() => changeView(true)}>
            <MapIcon size={16} />
            Map
          </button>
          <button aria-pressed={!map} onClick={() => changeView(false)}>
            <List size={16} />
            List
          </button>
        </div>
        <div className="locationTools">
          <label className="place">
            <MapPin size={17} />
            <select
              aria-label="District"
              value={area}
              onChange={(e) => {
                request.current++;
                locatePending(false);
                pick([]);
                focus(undefined);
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
            aria-busy={locating}
            disabled={locating}
            aria-label={gps ? "Use district centre" : "Use my location"}
            title={gps ? "Use district centre" : "Use my location"}
            aria-pressed={!!gps}
            onClick={() => {
              pick([]);
              focus(undefined);
              if (gps) fix(undefined);
              else locate();
            }}
          >
            <LocateFixed size={18} />
            <span>{gps ? "Using GPS" : "Use my location"}</span>
          </button>

          <label className="sortBy">
            <ArrowDownUp size={16} />
            <select
              aria-label="Sort professionals"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Nearest", "Top rated", "Lowest rate"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button
            className="tune"
            aria-label="Filters"
            aria-expanded={filters}
            aria-pressed={filters || active > 0}
            onClick={() => toggle(!filters)}
          >
            <SlidersHorizontal size={17} />
            <span>Filters</span>
            {!!active && <b>{active}</b>}
          </button>
        </div>
      </div>
      {note && (
        <div role="status" className="box">
          {note}
        </div>
      )}
      {filters && (
        <div className="exploreFilters">
          <label>
            Within
            <select
              value={radius}
              onChange={(e) => {
                pick([]);
                range(+e.target.value);
              }}
            >
              {[2, 5, 10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} km
                </option>
              ))}
            </select>
          </label>
          <label>
            Max hourly rate
            <select
              value={max}
              onChange={(e) => {
                pick([]);
                price(+e.target.value);
              }}
            >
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
              onChange={(e) => {
                pick([]);
                only(e.target.checked);
              }}
            />
            Available only
          </label>
          <button
            onClick={() => {
              range(20);
              price(1000000);
              only(true);
              pick([]);
            }}
          >
            <RotateCcw size={14} />
            Reset filters
          </button>
        </div>
      )}
      <div
        className={map ? "nearby" + (expanded ? " wideMap" : "") : "listOnly"}
      >
        {map && (
          <Districts
            key={area + String(!!gps)}
            expanded={expanded}
            expand={expand}
            hover={hover}
            target={target}
            ids={picked}
            select={(ids) => {
              focus(undefined);
              pick(ids);
            }}
            area={area}
            center={center}
            items={matches}
            gps={!!gps}
            open={open}
            now={now}
          />
        )}
        <div className="catalogue">
          <div className={map ? "compact" : "workerGrid"}>
            {(map ? matches : matches.slice(0, limit)).map((p) => (
              <WorkerCard
                key={p.id}
                p={p}
                available={p.until > now}
                selected={map && picked.includes(p.id)}
                highlight={highlight}
                open={() => open(p)}
                focus={
                  map
                    ? () => {
                        pick([p.id]);
                        focus({ id: p.id });
                      }
                    : undefined
                }
              />
            ))}
          </div>
          {!matches.length && (
            <div className="noPros">
              <SearchX size={28} />
              <h3>No professionals found</h3>
              <p>
                {!v.demo && !v.people.some((p) => p.id !== v.me && p.skill)
                  ? "No other members have listed a service yet. Try the interactive demo for a sample booking."
                  : "Try another district, service or price range."}
              </p>
              {(query || category || active > 0) && (
                <button onClick={clear}>
                  <RotateCcw size={16} />
                  Clear search and filters
                </button>
              )}
            </div>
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
