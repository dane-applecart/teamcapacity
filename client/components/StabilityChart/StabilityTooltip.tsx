import { BAND_COLOR, BAND_LABEL, type StabilityPoint } from "./trend";

type TooltipProps = {
  active?: boolean;
  payload?: { payload?: StabilityPoint }[];
};

export default function StabilityTooltip({ active, payload }: TooltipProps) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;

  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md min-w-[180px]">
      <div className="font-semibold mb-1">{p.name}</div>
      {p.cv == null || !p.band ? (
        <div className="text-muted-foreground">Not enough earlier iterations to score.</div>
      ) : (
        <div className="flex items-center gap-1.5 mb-1.5">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: BAND_COLOR[p.band] }} />
          <span>
            {p.cv}% variation · {BAND_LABEL[p.band]}
          </span>
        </div>
      )}
      <div className="text-muted-foreground mb-0.5">Finished per iteration</div>
      <ul className="space-y-0.5">
        {p.counts.map((c) => (
          <li key={c.name} className="flex justify-between gap-4">
            <span className={c.name === p.outlier ? "text-amber-400" : undefined}>
              {c.name}
              {c.name === p.outlier ? " (unusual)" : ""}
            </span>
            <span className="tabular-nums">{c.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
