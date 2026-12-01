import { z } from "@superblocksteam/sdk-api";

// Throughput stability: how much a team's finished-issue count varies across a
// rolling window of iterations, scored as the coefficient of variation
// (standard deviation / mean, as a percent). Lower is steadier.

/** Iterations in each rolling window. */
export const STABILITY_WINDOW = 4;

/** Earlier iterations to load so the first visible point has a full window. */
export const STABILITY_EXTRA_HISTORY = STABILITY_WINDOW - 1;

const NOT_DONE = /won'?t (do|fix)|duplicate|cannot reproduce|declined/i;

/** Resolved as real work, not Won't Do, Duplicate, Cannot Reproduce, or Declined. */
export function isFinished(resolution?: string | null, status?: string | null): boolean {
  return !NOT_DONE.test(resolution ?? "") && !NOT_DONE.test(status ?? "");
}

/** Band edges, in percent. */
export const STEADY_MAX = 25;
export const VARIABLE_MAX = 50;

const BandSchema = z.enum(["steady", "variable", "unstable"]);
export type StabilityBand = z.infer<typeof BandSchema>;

export const StabilitySchema = z.object({
  window: z.number(),
  /** Past iterations available, including the extra history loaded for the first points. */
  historyCount: z.number(),
  points: z.array(
    z.object({
      name: z.string(),
      /** Coefficient of variation in percent, or null when the window isn't full or nothing finished. */
      cv: z.number().nullable(),
      band: BandSchema.nullable(),
      /** Finished counts in the window, oldest first. */
      counts: z.array(z.object({ name: z.string(), n: z.number() })),
      /** An iteration in the window that finished far more or less than the others. */
      outlier: z.string().nullable(),
    }),
  ),
});
export type Stability = z.infer<typeof StabilitySchema>;

export function bandFor(cv: number): StabilityBand {
  if (cv < STEADY_MAX) return "steady";
  if (cv <= VARIABLE_MAX) return "variable";
  return "unstable";
}

const mean = (xs: number[]) => xs.reduce((a, v) => a + v, 0) / xs.length;

/** An iteration that finished more than double the average of the rest of its window, e.g. a backlog cleanup. */
function findOutlier(win: { name: string; n: number }[]): string | null {
  let worst: { name: string; ratio: number } | null = null;
  for (let i = 0; i < win.length; i++) {
    const others = win.filter((_, j) => j !== i).map((w) => w.n);
    const base = mean(others);
    if (base < 3) continue; // too few issues to call anything unusual
    const ratio = win[i].n / base;
    if (ratio > 2 && (!worst || ratio > worst.ratio)) worst = { name: win[i].name, ratio };
  }
  return worst?.name ?? null;
}

/**
 * One point per visible iteration. `history` is every past iteration loaded,
 * oldest first; the last `lookback` of them are shown. Each point scores the
 * window of `STABILITY_WINDOW` iterations ending with that iteration.
 */
export function computeStability(history: { name: string; n: number }[], lookback: number): Stability {
  const start = Math.max(0, history.length - lookback);
  const points = history.slice(start).map((it, k) => {
    const idx = start + k;
    const win = history.slice(Math.max(0, idx - STABILITY_WINDOW + 1), idx + 1);
    let cv: number | null = null;
    if (win.length === STABILITY_WINDOW) {
      const m = mean(win.map((w) => w.n));
      if (m > 0) {
        const sd = Math.sqrt(mean(win.map((w) => (w.n - m) ** 2)));
        cv = Math.round((sd / m) * 1000) / 10;
      }
    }
    return {
      name: it.name,
      cv,
      band: cv == null ? null : bandFor(cv),
      counts: win,
      outlier: win.length === STABILITY_WINDOW ? findOutlier(win) : null,
    };
  });
  return { window: STABILITY_WINDOW, historyCount: history.length, points };
}
