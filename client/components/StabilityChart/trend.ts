import type { Stability } from "../../../server/apis/jira/stability.js";

export type StabilityPoint = Stability["points"][number];
export type Trend = "more" | "less" | "same";

/** Percentage-point change in variation needed to count as a real shift. */
export const TREND_THRESHOLD = 5;

export const BAND_LABEL = { steady: "Steady", variable: "Variable", unstable: "Unstable" } as const;

export const BAND_COLOR = {
  steady: "oklch(0.66 0.17 155)",
  variable: "oklch(0.78 0.15 80)",
  unstable: "oklch(0.64 0.21 25)",
} as const;

export function scored(points: StabilityPoint[]) {
  return points.filter((p): p is StabilityPoint & { cv: number } => p.cv != null);
}

/** Compare the first and last scored points in the look-back. */
export function stabilityTrend(points: StabilityPoint[]) {
  const s = scored(points);
  if (s.length < 2) return null;
  const first = s[0];
  const last = s[s.length - 1];
  const delta = Math.round((last.cv - first.cv) * 10) / 10;
  const trend: Trend = delta <= -TREND_THRESHOLD ? "more" : delta >= TREND_THRESHOLD ? "less" : "same";
  return { first, last, delta, trend };
}

/** Iterations that skew the score, with the points whose windows include them. */
export function outliers(points: StabilityPoint[]) {
  const map = new Map<string, { name: string; n: number; affected: string[] }>();
  for (const p of points) {
    if (!p.outlier || p.cv == null) continue;
    const it = p.counts.find((c) => c.name === p.outlier);
    if (!it) continue;
    const entry = map.get(it.name) ?? { name: it.name, n: it.n, affected: [] };
    entry.affected.push(p.name);
    map.set(it.name, entry);
  }
  return [...map.values()];
}
