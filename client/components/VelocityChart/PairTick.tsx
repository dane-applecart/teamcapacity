/** Space around each sprint's pair of bars, and the widest a bar may get. */
export const CATEGORY_GAP = 0.2; // fraction of each sprint's slot left empty
export const BAR_GAP = 4; // px between the Committed and Completed bars
export const MAX_BAR = 56;

type PairTickProps = {
  x?: number;
  y?: number;
  width?: number;
  visibleTicksCount?: number;
  payload?: { value?: string | number; offset?: number };
};

/** Matches how the chart sizes two bars inside one sprint's slot. */
function barWidth(band: number) {
  const usable = band * (1 - CATEGORY_GAP);
  return Math.min(MAX_BAR, (usable - BAR_GAP) / 2);
}

/**
 * X-axis label for one sprint: "Committed" and "Completed" under their bars,
 * with the sprint name centered below the pair. Shortens the labels when the
 * bars are too narrow to fit the full words.
 */
export default function PairTick({ x = 0, y = 0, width = 0, visibleTicksCount = 1, payload }: PairTickProps) {
  const band = payload?.offset ? payload.offset * 2 : width / Math.max(visibleTicksCount, 1);
  const bar = barWidth(band);
  const offset = (bar + BAR_GAP) / 2;

  const full = bar >= 50;
  const left = full ? "Committed" : "Cmtd";
  const right = full ? "Completed" : "Done";
  const size = full ? 10 : 9;

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={-offset} y={10} textAnchor="middle" fontSize={size}>
        {left}
      </text>
      <text x={offset} y={10} textAnchor="middle" fontSize={size}>
        {right}
      </text>
      <text x={0} y={27} textAnchor="middle" fontSize={12} fontWeight={600} style={{ fill: "var(--foreground)" }}>
        {payload?.value}
      </text>
    </g>
  );
}
