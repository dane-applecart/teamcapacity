import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Card } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import type { Measure } from "@/components/MeasureToggle";
import PairTick, { BAR_GAP, CATEGORY_GAP, MAX_BAR } from "./PairTick";
import VelocityTooltip, { STACK_PARTS, type Stack, type VelocityRow } from "./VelocityTooltip";

type SprintMetrics = {
  committed_n: number; committed_pts: number;
  completed_n: number; completed_pts: number;
  carried_n: number; carried_pts: number;
  done_added_n: number; done_added_pts: number;
  done_planned_n: number; done_planned_pts: number;
};

type VelocityChartProps = {
  sprints: { name: string; con: SprintMetrics }[];
  measure: Measure;
  /** Heading override, e.g. for a squad breakout. */
  title?: string;
};

const COLORS = {
  carried: STACK_PARTS.committed.parts[0].color,
  fresh: STACK_PARTS.committed.parts[1].color,
  planned: STACK_PARTS.completed.parts[0].color,
  added: STACK_PARTS.completed.parts[1].color,
};

const CHART_CONFIG = {
  carried: { label: "Carried in", color: COLORS.carried },
  fresh: { label: "New this sprint", color: COLORS.fresh },
  planned: { label: "Planned work", color: COLORS.planned },
  added: { label: "Added mid-sprint", color: COLORS.added },
} satisfies ChartConfig;

const TOP = [4, 4, 0, 0] as [number, number, number, number];

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </div>
  );
}

export default function VelocityChart({ sprints, measure, title }: VelocityChartProps) {
  // Which bar (Committed or Completed) the cursor is over, so the hover card only describes that one.
  const [hovered, setHovered] = useState<Stack | null>(null);

  const pick = (m: SprintMetrics, base: "committed" | "completed" | "carried" | "done_added" | "done_planned") =>
    measure === "pts" ? m[`${base}_pts`] : m[`${base}_n`];

  const chartData = useMemo<VelocityRow[]>(
    () =>
      sprints.map((s) => ({
        name: s.name,
        carried: pick(s.con, "carried"),
        fresh: pick(s.con, "committed") - pick(s.con, "carried"),
        planned: pick(s.con, "done_planned"),
        added: pick(s.con, "done_added"),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sprints, measure],
  );

  const totals = useMemo(() => {
    const committed = sprints.reduce((a, s) => a + pick(s.con, "committed"), 0);
    const completed = sprints.reduce((a, s) => a + pick(s.con, "completed"), 0);
    const throughput = sprints.reduce((a, s) => a + s.con.completed_n, 0) / (sprints.length || 1);
    return {
      committed,
      completed,
      pct: committed ? Math.round((completed / committed) * 100) : 0,
      avg: (completed / (sprints.length || 1)).toFixed(1),
      throughput: throughput.toFixed(1),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprints, measure]);

  const unit = measure === "pts" ? "pts" : "issues";

  const barProps = (stack: Stack) => ({
    stackId: stack,
    isAnimationActive: false,
    onMouseEnter: () => setHovered(stack),
    onMouseLeave: () => setHovered(null),
  });

  return (
    <Card className="p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold">
          {title ?? `Last ${sprints.length} ${sprints.length === 1 ? "sprint" : "sprints"}`}
        </h2>
        <p className="text-sm text-muted-foreground">
          Average throughput: <span className="font-semibold text-foreground">{totals.throughput}</span> issues
          completed per sprint
        </p>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground mb-3">
        <span className="font-semibold text-foreground">Committed</span>
        <Swatch color={COLORS.carried} label="Carried in" />
        <Swatch color={COLORS.fresh} label="New this sprint" />
        <span className="mx-1">|</span>
        <span className="font-semibold text-foreground">Completed</span>
        <Swatch color={COLORS.planned} label="Planned work" />
        <Swatch color={COLORS.added} label="Added mid-sprint" />
      </div>

      <div className="h-[320px]">
        <ChartContainer config={CHART_CONFIG} className="h-full w-full aspect-auto pt-4 pr-4">
          <BarChart
            data={chartData}
            barGap={BAR_GAP}
            barCategoryGap={`${CATEGORY_GAP * 100}%`}
            maxBarSize={MAX_BAR}
            accessibilityLayer
            onMouseLeave={() => setHovered(null)}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              interval={0}
              height={40}
              tick={<PairTick />}
            />
            <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
            <Tooltip
              cursor={false}
              shared={false}
              isAnimationActive={false}
              content={<VelocityTooltip stack={hovered} unit={unit} />}
            />
            <Bar dataKey="carried" fill="var(--color-carried)" {...barProps("committed")} />
            <Bar dataKey="fresh" fill="var(--color-fresh)" radius={TOP} {...barProps("committed")} />
            <Bar dataKey="planned" fill="var(--color-planned)" {...barProps("completed")} />
            <Bar dataKey="added" fill="var(--color-added)" radius={TOP} {...barProps("completed")} />
          </BarChart>
        </ChartContainer>
      </div>

      <p className="text-xs text-muted-foreground mt-2">
        {sprints.length}-sprint total: {totals.completed} of {totals.committed} {unit} completed ({totals.pct}%), an average of{" "}
        {totals.avg} {unit} per sprint
      </p>
    </Card>
  );
}
