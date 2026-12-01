import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { LineChart } from "@/components/ui/line-chart";
import type { Measure } from "@/components/MeasureToggle";

type BurndownData = {
  dates: string[];
  todayIndex: number;
  initial_pts: number;
  initial_n: number;
  remaining_pts: (number | null)[];
  remaining_n: (number | null)[];
  scope_pts: number[];
  scope_n: number[];
};

type BurndownChartProps = {
  burndown: BurndownData;
  measure: Measure;
  /** Heading override, e.g. for a squad breakout. */
  title?: string;
};

export default function BurndownChart({ burndown, measure, title = "Sprint burndown" }: BurndownChartProps) {
  const initial = measure === "pts" ? burndown.initial_pts : burndown.initial_n;
  const remaining = measure === "pts" ? burndown.remaining_pts : burndown.remaining_n;
  const scope = measure === "pts" ? burndown.scope_pts : burndown.scope_n;
  const unit = measure === "pts" ? "pts" : "issues";

  const chartData = useMemo(() => {
    const last = Math.max(1, burndown.dates.length - 1);
    return burndown.dates.map((date, i) => ({
      date: date.slice(5).replace("-", "/"),
      Ideal: Math.round(initial * (1 - i / last) * 10) / 10,
      Remaining: remaining[i],
    }));
  }, [burndown.dates, initial, remaining]);

  const todayRemaining = remaining[burndown.todayIndex] ?? 0;
  const scopeNow = scope[burndown.todayIndex] ?? initial;
  const burned = Math.max(0, scopeNow - todayRemaining);

  return (
    <Card className="p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">
          {todayRemaining} {unit} remaining. {burned} done of {scopeNow} in scope
          {scopeNow !== initial ? ` (started with ${initial} committed)` : ""}.
        </p>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground mb-3">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: "oklch(0.70 0 0)" }} />
          Ideal
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: "oklch(0.50 0.14 260)" }} />
          Actual remaining
        </div>
      </div>

      <div className="h-[300px]">
        <LineChart
          data={chartData}
          xAxisKey="date"
          categories={["Ideal", "Remaining"]}
          colors={["oklch(0.70 0 0)", "oklch(0.50 0.14 260)"]}
          showXAxis
          showYAxis
          showTooltip
          gridStyle="dashed"
          lineType="linear"
          strokeWidth={2}
          showDots
          connectNulls={false}
          enableAnimation={false}
        />
      </div>
    </Card>
  );
}
