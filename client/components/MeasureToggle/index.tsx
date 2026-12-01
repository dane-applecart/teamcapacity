export type Measure = "n" | "pts";

type MeasureToggleProps = {
  value: Measure;
  onChange: (value: Measure) => void;
};

/** Issue count is first and the default; story points are optional. */
export default function MeasureToggle({ value, onChange }: MeasureToggleProps) {
  const options: { value: Measure; label: string }[] = [
    { value: "n", label: "Issue count" },
    { value: "pts", label: "Story points" },
  ];
  return (
    <div className="flex shrink-0 items-center rounded-lg border border-border overflow-hidden">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          className={`px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
            value === o.value
              ? "bg-accent font-semibold text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
