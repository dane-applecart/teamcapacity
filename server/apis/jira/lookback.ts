/**
 * How many past iterations the dashboard can look back over. Plain data with no
 * imports so both the server APIs and the client selector can read it.
 */
export const LOOKBACK_OPTIONS = [4, 6, 8, 12] as const;
export type Lookback = (typeof LOOKBACK_OPTIONS)[number];
export const DEFAULT_LOOKBACK: Lookback = 4;

export function parseLookback(value: string | null): Lookback {
  const n = Number(value);
  return (LOOKBACK_OPTIONS as readonly number[]).includes(n) ? (n as Lookback) : DEFAULT_LOOKBACK;
}
