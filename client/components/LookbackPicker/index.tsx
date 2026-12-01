import { LOOKBACK_OPTIONS, type Lookback } from "../../../server/apis/jira/lookback.js";

type LookbackPickerProps = {
  value: Lookback;
  onChange: (value: Lookback) => void;
};

/** How many past iterations the charts and averages cover. */
export default function LookbackPicker({ value, onChange }: LookbackPickerProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="text-xs text-muted-foreground whitespace-nowrap">Look back</span>
      <div
        role="radiogroup"
        aria-label="Iterations to look back"
        className="flex items-center rounded-lg border border-border overflow-hidden"
      >
        {LOOKBACK_OPTIONS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} iterations`}
            className={`px-2.5 py-1.5 text-sm tabular-nums transition-colors ${
              value === n
                ? "bg-accent font-semibold text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
