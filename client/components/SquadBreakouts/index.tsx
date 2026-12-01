import { Card } from "@/components/ui/card";
import type { Measure } from "@/components/MeasureToggle";
import SprintSummaryCards from "@/components/SprintSummaryCards";
import BurndownChart from "@/components/BurndownChart";
import VelocityChart from "@/components/VelocityChart";
import StabilityChart from "@/components/StabilityChart";
import SquadHeading from "@/components/SquadHeading";
import UntaggedNote from "@/components/UntaggedNote";
import type { ScrumDashboard as ScrumData } from "../../../server/apis/jira/scrum-metrics.js";

type Props = {
  data: ScrumData;
  measure: Measure;
};

function Empty({ text }: { text: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted-foreground">{text}</p>
    </Card>
  );
}

/** Per-squad cards and burndown, shown under the team-wide current sprint. */
export function SquadCurrentBreakouts({ data, measure }: Props) {
  const { squads, untagged, issuesByKey } = data;
  if (!squads.length) return null;
  return (
    <div className="flex flex-col gap-4">
      {untagged && (
        <UntaggedNote untagged={untagged} jiraLabels={squads.map((s) => s.jiraLabel)} view="current" measure={measure} />
      )}
      {squads.map((s) => (
        <section key={s.key} className="flex flex-col gap-4">
          <SquadHeading label={s.label} jiraLabel={s.jiraLabel} />
          {s.current && s.burndown ? (
            <>
              <SprintSummaryCards current={s.current} issuesByKey={issuesByKey} measure={measure} />
              <BurndownChart burndown={s.burndown} measure={measure} title={`${s.label} · Sprint burndown`} />
            </>
          ) : (
            <Empty text={`No ${s.label} issues in this sprint.`} />
          )}
        </section>
      ))}
    </div>
  );
}

/**
 * Per-squad sprint history: committed vs. completed, then throughput stability.
 * Shown under the Full Team pair on the sprint history tab.
 */
export function SquadHistoryBreakouts({ data, measure }: Props) {
  const { squads, untagged } = data;
  if (!squads.length) return null;
  return (
    <div className="flex flex-col gap-4">
      {untagged && (
        <UntaggedNote untagged={untagged} jiraLabels={squads.map((s) => s.jiraLabel)} view="history" measure={measure} />
      )}
      {squads.map((s) => (
        <section key={s.key} className="flex flex-col gap-4">
          <SquadHeading label={s.label} jiraLabel={s.jiraLabel} />
          {s.sprints.length ? (
            <VelocityChart sprints={s.sprints} measure={measure} title={`${s.label} · Committed vs. completed`} />
          ) : (
            <Empty text={`No closed sprints with ${s.label} work yet.`} />
          )}
          <StabilityChart stability={s.stability} unit="sprint" title={`${s.label} Throughput Stability`} />
        </section>
      ))}
    </div>
  );
}
