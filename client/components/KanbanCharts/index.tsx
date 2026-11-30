import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { BarChart } from "@/components/ui/bar-chart";
import type { KanbanDashboard } from "../../../server/apis/jira/kanban-metrics.js";

const FINISHED = "oklch(0.62 0.18 155)";
const CREATED = "oklch(0.58 0.16 250)";
const CLOSED = "oklch(0.50 0.14 260)";

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </div>
  );
}

const label = (it: KanbanDashboard["iterations"][number]) => (it.isCurrent ? `${it.name} (current)` : it.name);

export function ThroughputChart({ iterations }: { iterations: KanbanDashboard["iterations"] }) {
  const data = useMemo(() => iterations.map((it) => ({ name: label(it), Finished: it.finished_n })), [iterations]);
  const closed = iterations.filter((it) => !it.isCurrent);
  const avg = closed.length ? closed.reduce((a, it) => a + it.finished_n, 0) / closed.length : 0;

  return (
    <Card className="p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold">Throughput by iteration</h2>
        <p className="text-sm text-muted-foreground">
          Average throughput: <span className="font-semibold text-foreground">{avg.toFixed(1)}</span> issues finished
          per iteration (last {closed.length})
        </p>
      </div>
      <div className="h-[280px]">
        <BarChart
          data={data}
          xAxisKey="name"
          categories={["Finished"]}
          colors={[FINISHED]}
          showXAxis
          showYAxis
          showTooltip
          gridStyle="dashed"
          barRadius={4}
          enableAnimation={false}
        />
      </div>
    </Card>
  );
}

export function CreatedVsClosedChart({ iterations }: { iterations: KanbanDashboard["iterations"] }) {
  const data = useMemo(
    () => iterations.map((it) => ({ name: label(it), Created: it.created_n, Closed: it.closed_n })),
    [iterations],
  );
  const created = iterations.reduce((a, it) => a + it.created_n, 0);
  const closed = iterations.reduce((a, it) => a + it.closed_n, 0);
  const net = created - closed;

  return (
    <Card className="p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold">Created vs. closed</h2>
        <p className="text-sm text-muted-foreground">
          {created} created and {closed} closed across these iterations.{" "}
          {net > 0 ? `The backlog grew by ${net}.` : net < 0 ? `The backlog shrank by ${-net}.` : "The backlog held steady."}
        </p>
      </div>
      <div className="flex gap-5 text-xs text-muted-foreground mb-3">
        <Swatch color={CREATED} label="Created" />
        <Swatch color={CLOSED} label="Closed" />
      </div>
      <div className="h-[240px]">
        <BarChart
          data={data}
          xAxisKey="name"
          categories={["Created", "Closed"]}
          colors={[CREATED, CLOSED]}
          showXAxis
          showYAxis
          showTooltip
          gridStyle="dashed"
          barRadius={4}
          enableAnimation={false}
        />
      </div>
    </Card>
  );
}
