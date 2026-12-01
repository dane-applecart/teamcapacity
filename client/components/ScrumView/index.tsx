import { useState } from "react";
import { Card } from "@/components/ui/card";
import ViewTabs from "@/components/ViewTabs";
import MeasureToggle, { type Measure } from "@/components/MeasureToggle";
import SprintSummaryCards from "@/components/SprintSummaryCards";
import BurndownChart from "@/components/BurndownChart";
import VelocityChart from "@/components/VelocityChart";
import IssueTable from "@/components/IssueTable";
import DataNotice from "@/components/DataNotice";
import StabilityChart from "@/components/StabilityChart";
import {
  SquadCurrentBreakouts,
  SquadHistoryBreakouts,
} from "@/components/SquadBreakouts";
import type { ScrumDashboard as ScrumData } from "../../../server/apis/jira/scrum-metrics.js";

type TabId = "current" | "history";

function healthMessages(data: ScrumData, lookback: number): string[] {
  const { health, current } = data;
  const msgs: string[] = [];
  if (health.closedSprintCount === 0) {
    msgs.push("This board has no closed sprints yet, so there's no sprint history to compare.");
  } else if (health.closedSprintCount < lookback) {
    const n = health.closedSprintCount;
    msgs.push(
      `Only ${n} closed ${n === 1 ? "sprint" : "sprints"} so far, so the history covers ${n} instead of ${lookback}. Averages will settle as more sprints close.`,
    );
  }
  if (!current && health.lastClosedName) {
    msgs.push(
      `No sprint is active. The last one, ${health.lastClosedName}, closed on ${health.lastClosedEnd ?? "an unknown date"}.`,
    );
  }
  if (current && health.activeOverdueDays) {
    msgs.push(
      `${current.name} was due to end on ${current.end} and is still open ${health.activeOverdueDays} days later. Its numbers keep growing until the sprint is closed in Jira.`,
    );
  }
  return msgs;
}

export default function ScrumView({ data, lookback }: { data: ScrumData; lookback: number }) {
  const [tab, setTab] = useState<TabId>("current");
  const [measure, setMeasure] = useState<Measure>("n");
  const { current, burndown, sprints, issuesByKey, stability } = data;
  const notices = healthMessages(data, lookback);
  const shown = sprints.length || lookback;

  return (
    <div className="flex flex-col gap-6">
      <DataNotice messages={notices} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ViewTabs<TabId>
          tabs={[
            { id: "current", label: current ? `Current sprint (${current.name})` : "Current sprint" },
            { id: "history", label: `Last ${shown} ${shown === 1 ? "sprint" : "sprints"}` },
          ]}
          value={tab}
          onChange={setTab}
        />
        <MeasureToggle value={measure} onChange={setMeasure} />
      </div>

      {tab === "current" ? (
        current && burndown ? (
          <>
            <p className="text-sm text-muted-foreground -mt-2">
              {current.name}: {current.start} to {current.end}
            </p>
            <SprintSummaryCards current={current} issuesByKey={issuesByKey} measure={measure} />
            <BurndownChart burndown={burndown} measure={measure} />
            <SquadCurrentBreakouts data={data} measure={measure} />
            <Card className="p-5 gap-6">
              <IssueTable title="Committed" keys={current.committed} issuesByKey={issuesByKey} />
              <IssueTable title="Completed" keys={current.completed} issuesByKey={issuesByKey} />
              <IssueTable title="Carried over from previous sprint" keys={current.carried} issuesByKey={issuesByKey} />
            </Card>
          </>
        ) : (
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">
              There's no active sprint on this board right now. Open the past sprints tab to see history.
            </p>
          </Card>
        )
      ) : (
        <>
          {sprints.length ? (
            <VelocityChart
              sprints={sprints}
              measure={measure}
              title={
                data.squads.length
                  ? `Full Team - Last ${sprints.length} ${sprints.length === 1 ? "Sprint" : "Sprints"}`
                  : undefined
              }
            />
          ) : (
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">No closed sprints yet, so there's nothing to chart.</p>
            </Card>
          )}
          <StabilityChart
            stability={stability}
            unit="sprint"
            title={data.squads.length ? "Full Team Throughput Stability" : undefined}
          />
          <SquadHistoryBreakouts data={data} measure={measure} />
        </>
      )}

      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          <strong>Committed</strong>: in the sprint and created before it started. Issues created after the sprint
          started count as added mid-sprint.
        </p>
        <p>
          <strong>Carried in</strong>: in the previous sprint too, and not finished there.
        </p>
        <p>
          <strong>Completed</strong>: moved to Done during the sprint. Each issue counts in one sprint only.
        </p>
        <p>Story points use the current estimate, and unestimated issues count as 0. Epics are excluded.</p>
      </div>
    </div>
  );
}
