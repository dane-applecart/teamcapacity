import { useMemo } from "react";
import type { IconName } from "lucide-react/dynamic";
import { Icon } from "@/components/ui/icon";
import type { Measure } from "@/components/MeasureToggle";
import MetricCard from "@/components/MetricCard";

type IssueInfo = { sp: number | null };

type CurrentSprint = {
  committed: string[];
  completed: string[];
  carried: string[];
};

type SprintSummaryCardsProps = {
  current: CurrentSprint;
  issuesByKey: Record<string, IssueInfo>;
  measure: Measure;
};

const sumPts = (keys: string[], byKey: Record<string, IssueInfo>) =>
  keys.reduce((a, k) => a + (byKey[k]?.sp ?? 0), 0);

export default function SprintSummaryCards({ current, issuesByKey, measure }: SprintSummaryCardsProps) {
  const cards = useMemo(() => {
    const completedSet = new Set(current.completed);
    const remainingKeys = current.committed.filter((k) => !completedSet.has(k));
    const rows: { label: string; keys: string[]; icon: IconName; color: string }[] = [
      { label: "Committed", keys: current.committed, icon: "clipboard-list", color: "text-chart-1" },
      { label: "Completed", keys: current.completed, icon: "circle-check-big", color: "text-chart-2" },
      { label: "Carried in", keys: current.carried, icon: "arrow-right-from-line", color: "text-chart-3" },
      { label: "Committed, not done", keys: remainingKeys, icon: "clock", color: "text-muted-foreground" },
    ];
    return rows.map((r) => {
      const n = r.keys.length;
      const pts = sumPts(r.keys, issuesByKey);
      return {
        ...r,
        value: measure === "n" ? n : pts,
        unit: measure === "n" ? (n === 1 ? "issue" : "issues") : "pts",
        secondary: measure === "n" ? `${pts} pts` : `${n} issues`,
      };
    });
  }, [current, issuesByKey, measure]);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <MetricCard
          key={c.label}
          label={c.label}
          icon={<Icon icon={c.icon} className={`w-4 h-4 ${c.color}`} />}
          value={c.value}
          unit={c.unit}
          detail={c.secondary}
        />
      ))}
    </div>
  );
}
