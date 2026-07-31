import type { RevealDirection } from "../components/livingPage/RevealPanel";
export type { RevealDirection } from "../components/livingPage/RevealPanel";

const DIRECTIONS: RevealDirection[] = ["left", "right", "top", "scale"];

// Approximates "no two panels visible on screen at once share the same
// direction" (Panel Reveal Animation addendum v3) using document order as a
// stand-in for viewport adjacency — panels close together in scroll order
// are the ones most likely to be on screen together. True real-time
// viewport-overlap tracking would need continuous re-computation as the
// user scrolls, which isn't worth the complexity here.
const LOOKBACK = 3;

export function assignRevealDirections(count: number): RevealDirection[] {
  const result: RevealDirection[] = [];
  for (let i = 0; i < count; i++) {
    const recent = result.slice(Math.max(0, i - LOOKBACK), i);
    const candidates = DIRECTIONS.filter((d) => !recent.includes(d));
    const pool = candidates.length > 0 ? candidates : DIRECTIONS;
    result.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return result;
}
