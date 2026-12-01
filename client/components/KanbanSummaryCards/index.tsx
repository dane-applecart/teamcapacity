import { useMemo } from "react";
import { Icon } from "@/components/ui/icon";
import MetricCard from "@/components/MetricCard";
import type { KanbanDashboard } from "../../../server/apis/jira/kanban-metrics.js";

type KanbanSummaryCardsProps = {
  current: NonNullable<KanbanDashboard["current"]>;
  iterations: KanbanDashboard["iterations"];
  cycleRecent: KanbanDashboard["cycleRecent"];
  wipCount: number;
  /** Number of closed iterations in the selected look-back. */
  pastCount: number;
};

const days = (v: number | null) => (v == null ? "–" : v.toFixed(1));

export default function KanbanSummaryCards({
  current,
  iterations,
  cycleRecent,
  wipCount,
  pastCount,
}: KanbanSummaryCardsProps) {
  const avgFinished = useMemo(() => {
    const closed = iterations.filter((it) => !it.isCurrent);
    return closed.length ? closed.reduce((a, it) => a + it.finished_n, 0) / closed.length : null;
  }, [iterations]);

  // Early in an iteration there may be nothing finished yet; fall back to recent iterations.
  const useCurrentCycle = current.cycle_sample_n > 0;
  const cycle = useCurrentCycle
    ? { avg: current.cycle_avg_days, p85: current.cycle_p85_days, n: current.cycle_sample_n, scope: "this iteration" }
    : {
        avg: cycleRecent.avg_days,
        p85: cycleRecent.p85_days,
        n: cycleRecent.sample_n,
        scope: `last ${pastCount} ${pastCount === 1 ? "iteration" : "iterations"}`,
      };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        label="Finished this iteration"
        icon={<Icon icon="circle-check-big" className="w-4 h-4 text-chart-2" />}
        value={current.finished_n}
        unit={current.finished_n === 1 ? "issue" : "issues"}
        detail={avgFinished == null ? undefined : `Avg ${avgFinished.toFixed(1)} per iteration`}
      />
      <MetricCard
        label="Avg cycle time"
        icon={<Icon icon="timer" className="w-4 h-4 text-chart-1" />}
        value={days(cycle.avg)}
        unit="days"
        detail={`${cycle.n} finished, ${cycle.scope}`}
      />
      <MetricCard
        label="85th percentile cycle time"
        icon={<Icon icon="gauge" className="w-4 h-4 text-chart-3" />}
        value={days(cycle.p85)}
        unit="days"
        detail={`85% finish within this, ${cycle.scope}`}
      />
      <MetricCard
        label="Work in progress"
        icon={<Icon icon="loader" className="w-4 h-4 text-muted-foreground" />}
        value={wipCount}
        unit={wipCount === 1 ? "issue" : "issues"}
        detail="In Progress or In Review now"
      />
    </div>
  );
}
