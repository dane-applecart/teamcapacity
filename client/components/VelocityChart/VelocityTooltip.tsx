export type Stack = "committed" | "completed";

export type VelocityRow = {
  name: string;
  carried: number;
  fresh: number;
  planned: number;
  added: number;
};

type Part = { key: keyof Omit<VelocityRow, "name">; label: string; color: string };

/** The two segments in each bar, bottom to top. */
export const STACK_PARTS: Record<Stack, { title: string; parts: Part[] }> = {
  committed: {
    title: "Committed",
    parts: [
      { key: "carried", label: "Carried in", color: "oklch(0.65 0.19 30)" },
      { key: "fresh", label: "New this sprint", color: "oklch(0.58 0.16 250)" },
    ],
  },
  completed: {
    title: "Completed",
    parts: [
      { key: "planned", label: "Planned work", color: "oklch(0.50 0.14 260)" },
      { key: "added", label: "Added mid-sprint", color: "oklch(0.62 0.18 155)" },
    ],
  },
};

type VelocityTooltipProps = {
  active?: boolean;
  payload?: { payload?: VelocityRow }[];
  stack: Stack | null;
  unit: string;
};

/** Hover card for the one bar under the cursor: its two segments and their total. */
export default function VelocityTooltip({ active, payload, stack, unit }: VelocityTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row || !stack) return null;

  const { title, parts } = STACK_PARTS[stack];
  const total = parts.reduce((sum, p) => sum + row[p.key], 0);

  return (
    <div className="min-w-[11rem] rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-xl">
      <div className="mb-1.5 font-semibold text-foreground">
        {row.name} · {title}
      </div>
      <div className="space-y-1">
        {/* List top segment first so the order matches the bar. */}
        {[...parts].reverse().map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
              {p.label}
            </span>
            <span className="font-mono font-medium tabular-nums text-foreground">{row[p.key]}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-border pt-1.5">
        <span className="font-medium text-foreground">Total</span>
        <span className="font-mono font-semibold tabular-nums text-foreground">
          {total} {unit}
        </span>
      </div>
    </div>
  );
}
