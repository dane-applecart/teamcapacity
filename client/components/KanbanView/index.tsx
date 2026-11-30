import { Card } from "@/components/ui/card";
import KanbanSummaryCards from "@/components/KanbanSummaryCards";
import { ThroughputChart, CreatedVsClosedChart } from "@/components/KanbanCharts";
import WipTable from "@/components/WipTable";
import DataNotice from "@/components/DataNotice";
import StabilityChart from "@/components/StabilityChart";
import type { KanbanDashboard } from "../../../server/apis/jira/kanban-metrics.js";

export default function KanbanView({ data, lookback }: { data: KanbanDashboard; lookback: number }) {
  const { current, iterations, cycleRecent, wip, stability } = data;
  const closedCount = iterations.filter((it) => !it.isCurrent).length;
  const notices =
    closedCount > 0 && closedCount < lookback
      ? [`The shared schedule only has ${closedCount} past iterations, so the history covers ${closedCount} instead of ${lookback}.`]
      : [];

  if (!iterations.length) {
    return (
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">No iterations found on the shared schedule.</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <DataNotice messages={notices} />
      {current && (
        <>
          <p className="text-sm text-muted-foreground">
            Current iteration {current.name}: {current.start} to {current.end}
          </p>
          <KanbanSummaryCards
            current={current}
            iterations={iterations}
            cycleRecent={cycleRecent}
            wipCount={wip.length}
            pastCount={closedCount}
          />
        </>
      )}

      <div className={`grid gap-6 ${iterations.length > 7 ? "" : "lg:grid-cols-2"}`}>
        <ThroughputChart iterations={iterations} />
        <CreatedVsClosedChart iterations={iterations} />
      </div>

      <StabilityChart stability={stability} unit="iteration" />

      <WipTable wip={wip} />

      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          <strong>Iterations</strong> follow the shared schedule (Connectors' sprint dates). Each runs until the next
          one starts.
        </p>
        <p>
          <strong>Finished</strong>: moved to Done during the iteration. Won't Do and Duplicate resolutions are left
          out. <strong>Closed</strong> counts every issue that moved to Done.
        </p>
        <p>
          <strong>Cycle time</strong>: days from first entering In Progress or In Review to moving to Done. Issues that
          skipped straight to Done aren't included.
        </p>
        <p>Epics and subtasks are excluded.</p>
      </div>
    </div>
  );
}
