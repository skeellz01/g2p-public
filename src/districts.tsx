import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { Crosshair, Minus, Plus, X } from "lucide-react";
import { Point } from "./locations";
import { Person, money } from "./model";
import { Face } from "./art";
type Listing = Person & { km: number; pos: Point };
type Group = { x: number; y: number; people: Listing[] };
export default function Districts({
  center,
  items,
  open,
  now,
  gps,
  area,
}: {
  center: Point;
  items: Listing[];
  open: (p: Person) => void;
  now: number;
  gps: boolean;
  area: string;
}) {
  const ref = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [ids, select] = useState<string[]>([]),
    [failed, error] = useState(false);
  const [lat, lng] = center;
  const bounds = JSON.stringify(items.map((p) => p.pos));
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
        error(false);
      })
      .on("tileerror", () => {
        if (!loaded) error(true);
      });
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el);

    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const m = map.current!;
    const points: Point[] = JSON.parse(bounds);
    const box = L.latLngBounds([[lat, lng], ...points]);
    m.fitBounds(box, { padding: [52, 68], maxZoom: 14, animate: false });
  }, [lat, lng, bounds]);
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
      const { x, y } = project(p.pos);
      const group = groups.find((g) => Math.hypot(g.x - x, g.y - y) < 54);
      if (group) group.people.push(p);
      else groups.push({ x, y, people: [p] });
    }
  const chosen = ids
    .map((id) => items.find((p) => p.id === id))
    .filter((p): p is Listing => !!p);
  return (
    <section className="mapArea" aria-label="Nearby workers map">
      <div ref={ref} className="tiles" />
      <div className="mapActions">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
          <Minus />
        </button>
        <button
          aria-label="Recenter map"
          onClick={() => map.current?.setView(center, 14)}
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
        const p = people[0],
          active = people.some((a) => ids.includes(a.id));
        const offset = here && Math.hypot(here.x - x, here.y - y) < 38 ? 56 : 0;
        return (
          <button
            className={
              "pin" +
              (active ? " selected" : "") +
              (p.until <= now ? " away" : "")
            }
            key={p.id}
            style={{ top: y - offset, left: x }}
            aria-label={
              people.length > 1
                ? people.length + " workers near " + p.area
                : "Show " + p.name + " on map"
            }
            onClick={() => {
              select(people.map((a) => a.id));
              if (window.matchMedia("(max-width:760px)").matches)
                ref.current?.parentElement?.scrollIntoView({ block: "center" });
            }}
          >
            <Face n={p.avatar} />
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
          {chosen.map((p) => (
            <div className="row" key={p.id}>
              <Face n={p.avatar} />
              <div className="grow">
                <strong>{p.name}</strong>
                <small>
                  {p.skill} · {p.km.toFixed(1)} km
                </small>
                <b>{money(p.rate)}/hr</b>
              </div>
              <button
                className="primary"
                disabled={p.until <= now}
                onClick={() => open(p)}
              >
                {p.until > now ? "Book" : "Offline"}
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
