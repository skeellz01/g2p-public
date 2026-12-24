import { areas, Person } from "./model";
export type Point = [number, number];
export function district(area: string): Point {
  return [areas[area][0], areas[area][1]];
}
export function coarse(lat: number, lng: number): Point {
  return [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100];
}
const demoPoints: Point[] = [
  [6.438, 3.467],
  [6.43, 3.414],
  [6.461, 3.431],
  [6.436, 3.452],
  [6.455, 3.478],
  [6.427, 3.435],
  [6.453, 3.446],
  [6.424, 3.454],
  [6.449, 3.491],
  [6.441, 3.426],
];
export function locationFor(p: Person, demo: boolean): Point {
  if (p.point) return p.point;
  const i = Number(p.id.slice(3));
  return demo && /^pro[0-9]$/.test(p.id) && Object.keys(areas)[i % 4] === p.area
    ? demoPoints[i]
    : district(p.area);
}
