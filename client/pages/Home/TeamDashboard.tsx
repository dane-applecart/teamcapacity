import { useApiData } from "@/hooks/useApiData.js";
import DashboardSkeleton from "@/components/DashboardSkeleton";
import ErrorBanner from "@/components/ErrorBanner";
import ScrumView from "@/components/ScrumView";
import KanbanView from "@/components/KanbanView";
import type { TeamDef } from "@/lib/teams";
import type { Lookback } from "../../../server/apis/jira/lookback.js";

/** One team's full dashboard: Scrum or Kanban depending on how the team works. */
export default function TeamDashboard({ team, lookback }: { team: TeamDef; lookback: Lookback }) {
  const isScrum = team.mode === "scrum";
  const inputs = { team: team.key, lookback };
  const scrum = useApiData("GetScrumDashboard", inputs, { enabled: isScrum, staleTime: 60_000 });
  const kanban = useApiData("GetKanbanDashboard", inputs, { enabled: !isScrum, staleTime: 60_000 });
  const active = isScrum ? scrum : kanban;

  if (active.loading) return <DashboardSkeleton />;
  if (active.isError && !active.data) {
    return (
      <ErrorBanner title={`Couldn't load ${team.label} from Jira`} error={active.error} onRetry={() => active.refetch()} />
    );
  }

  return (
    <div className={active.fetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
      {active.fetching && <p className="text-xs text-muted-foreground mb-2">Updating…</p>}
      {isScrum && scrum.data ? (
        <ScrumView key={team.key} data={scrum.data} lookback={lookback} />
      ) : !isScrum && kanban.data ? (
        <KanbanView data={kanban.data} lookback={lookback} />
      ) : null}
    </div>
  );
}
