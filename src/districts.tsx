import { Streets } from "./placeholders";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import {
  Crosshair,
  Minus,
  Plus,
  X,
  Maximize2,
  Minimize2,
  Star,
  ArrowUpRight,
} from "lucide-react";
import { Point } from "./locations";
import { Person, money } from "./model";
import { Face } from "./art";
type Listing = Person & { km: number; pos: Point };
type Group = { x: number; y: number; people: Listing[] };
export default function Districts({
  expanded,
  expand,
  hover,
  target,
  ids,
  select,
  center,
  items,
  open,
  now,
  gps,
  area,
}: {
  expanded: boolean;
  expand: (v: boolean) => void;
  hover: string;
  target?: { id: string };
  ids: string[];
  select: (ids: string[]) => void;
  center: Point;
  items: Listing[];
  open: (p: Person) => void;
  now: number;
  gps: boolean;
  area: string;
}) {
  const ref = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [painted, paint] = useState(false);
  const [failed, error] = useState(false);
  const [lat, lng] = center;
  const bounds = JSON.stringify(items.map((p) => p.pos).sort());
  useEffect(() => {
    const el = ref.current!;
    const m = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      minZoom: 5,
      maxZoom: 17,
      zoomSnap: 0.25,
      zoomAnimation: false,
    });
    map.current = m;
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, referrerPolicy: "origin" },
    ).addTo(m);
    let loaded = false;
    tiles
      .on("tileload", () => {
        loaded = true;
        paint(true);
        error(false);
      })
      .on("tileerror", () => {
        if (!loaded) error(true);
      });
    const timeout = window.setTimeout(() => {
      if (!loaded) error(true);
    }, 10000);
    const observer = new ResizeObserver(() =>
      m.invalidateSize({ animate: false }),
    );
    observer.observe(el);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  const activeTarget =
    target && ids.includes(target.id)
      ? items.find((p) => p.id === target.id)?.pos
      : undefined;
  const targetLat = activeTarget?.[0],
    targetLng = activeTarget?.[1];
  function fit(m: L.Map, points: Point[], origin: Point) {
    m.fitBounds(L.latLngBounds([origin, ...points]), {
      paddingTopLeft: [42, 72],
      paddingBottomRight: [68, 60],
      maxZoom: 14,
      animate: false,
    });
  }
  useEffect(() => {
    const m = map.current!;
    m.invalidateSize({ animate: false });
    const points: Point[] = JSON.parse(bounds);
    const refit = () => fit(m, points, [lat, lng]);
    refit();
    m.on("resize", refit);
    return () => {
      m.off("resize", refit);
    };
  }, [lat, lng, bounds, expanded]);
  useEffect(() => {
    if (targetLat === undefined || targetLng === undefined) return;
    const m = map.current!;
    m.setView([targetLat, targetLng], Math.max(m.getZoom(), 14), {
      animate: false,
    });
    m.panBy([0, Math.round(m.getSize().y * 0.12)], { animate: false });
    ref.current?.parentElement?.scrollIntoView({
      block: "center",
      behavior: "smooth",
    });
  }, [target, targetLat, targetLng]);

  const [projection, setProjection] = useState<{
    origin: L.Point;
    zoom: number;
  }>();
  useEffect(() => {
    const m = map.current!;
    const update = () =>
      setProjection({
        origin: m.project(m.getCenter()).subtract(m.getSize().divideBy(2)),
        zoom: m.getZoom(),
      });
    m.on("move resize zoom", update);
    queueMicrotask(() => {
      if (map.current === m) update();
    });
    return () => {
      m.off("move resize zoom", update);
    };
  }, []);
  function project(p: Point) {
    return L.CRS.EPSG3857.latLngToPoint(L.latLng(p), projection!.zoom).subtract(
      projection!.origin,
    );
  }
  const groups: Group[] = [];
  const here = projection && project(center);
  if (here)
    for (const p of items) {
      const projected = project(p.pos);
      const x = projected.x;
      // Keep the centre marker and its district label clear of clustered avatars.
      const overlaps =
        Math.abs(here.x - x) < 75 &&
        projected.y > here.y - 38 &&
        projected.y < here.y + 70;
      const y = overlaps
        ? here.y + (projected.y > here.y + 17 ? 78 : -55)
        : projected.y;
      const group = groups.find((g) => Math.hypot(g.x - x, g.y - y) < 56);
      if (group) group.people.push(p);
      else groups.push({ x, y, people: [p] });
    }
  const chosen = ids
    .map((id) => items.find((p) => p.id === id))
    .filter((p): p is Listing => !!p);
  return (
    <section className="mapArea" aria-label="Nearby workers map">
      <div ref={ref} className="tiles" />
      {!painted && !failed && <Streets />}
      <button
        className="sizeMap"
        aria-label={expanded ? "Collapse map" : "Expand map"}
        onClick={() => {
          expand(!expanded);
          requestAnimationFrame(() =>
            ref.current?.parentElement?.scrollIntoView({ block: "center" }),
          );
        }}
      >
        {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}{" "}
        {expanded ? "Collapse" : "Expand"}
      </button>
      <div className="mapActions">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
          <Minus />
        </button>
        <button
          aria-label="Recenter map"
          onClick={() => {
            select([]);
            fit(
              map.current!,
              items.map((p) => p.pos),
              center,
            );
          }}
        >
          <Crosshair />
        </button>
      </div>
      {here && (
        <div className="here" style={{ left: here.x, top: here.y }}>
          <b />
          {gps ? "You" : area}
        </div>
      )}
      {groups.map(({ x, y, people }) => {
        const p =
            people.find((a) => a.id === hover) ??
            people.find((a) => ids.includes(a.id)) ??
            people[0],
          active = people.some((a) => ids.includes(a.id));

        return (
          <button
            className={
              "pin" +
              (active || p.id === hover ? " selected" : "") +
              (p.until <= now ? " away" : "")
            }
            key={people[0].id}
            style={{ top: y, left: x }}
            aria-label={
              people.length > 1
                ? people.length + " workers near " + p.area
                : "Show " + p.name + " on map"
            }
            onClick={() => {
              const m = map.current!;
              const size = m.getSize();
              const sheetHeight = Math.min(
                size.y * 0.52,
                52 + people.length * 79,
              );
              if (
                y > size.y - sheetHeight - 58 ||
                y < 76 ||
                x < 38 ||
                x > size.x - 76
              ) {
                m.panBy(
                  [
                    Math.round(x - size.x / 2),
                    Math.round(y - (size.y - sheetHeight) / 2),
                  ],
                  { animate: false },
                );
              }
              select(people.map((a) => a.id));
              if (window.matchMedia("(max-width:760px)").matches)
                ref.current?.parentElement?.scrollIntoView({ block: "center" });
            }}
          >
            <Face n={p.avatar} />
            {p.id === hover && (
              <span className="pinLabel">
                {p.name} · {money(p.rate)}/hr
              </span>
            )}
            {people.length > 1 ? <b>{people.length}</b> : <i />}
          </button>
        );
      })}
      {failed && (
        <span className="mapWarning">
          Street tiles unavailable · Showing approximate pins
        </span>
      )}
      {chosen.length > 0 && (
        <div className="mapSheet">
          <button
            className="close"
            aria-label="Close map details"
            onClick={() => select([])}
          >
            <X size={16} />
          </button>
          <div className="sheetHeading">
            {chosen.length === 1
              ? "Worker details"
              : chosen.length + " nearby professionals"}
          </div>
          {chosen.map((p) => (
            <div className="row" key={p.id}>
              <Face n={p.avatar} />
              <div className="grow">
                <strong>{p.name}</strong>
                <small>
                  {p.skill} · {p.km.toFixed(1)} km
                </small>
                <div className="mapPrice">
                  <b>{money(p.rate)}/hr</b>
                  <Star size={13} fill="#f5b640" stroke="none" />
                  {p.count ? p.stars.toFixed(2) : "New"}
                </div>
              </div>
              <button
                className="primary"
                disabled={p.until <= now}
                onClick={() => open(p)}
              >
                {p.until > now ? (
                  <>
                    Book
                    <ArrowUpRight size={15} />
                  </>
                ) : (
                  "Offline"
                )}
              </button>
            </div>
          ))}
        </div>
      )}
      <a
        className="credit"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </section>
  );
}
