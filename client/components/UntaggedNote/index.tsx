import { Icon } from "@/components/ui/icon";
import type { Untagged } from "../../../server/apis/jira/scrum-metrics.js";

type CountPair = { n: number; pts: number };

const fmt = (c: CountPair, measure: "n" | "pts") =>
  measure === "pts" ? `${c.pts} ${c.pts === 1 ? "pt" : "pts"}` : `${c.n} ${c.n === 1 ? "issue" : "issues"}`;

type Props = {
  untagged: Untagged;
  /** Labels the squads are split by, e.g. ["dmi-fs", "dmi-de"]. */
  jiraLabels: string[];
  /** Which view the note sits under. */
  view: "current" | "history";
  measure: "n" | "pts";
};

/**
 * Explains how much of the team-wide total isn't in any squad breakout.
 * Renders nothing when every issue has a squad label.
 */
export default function UntaggedNote({ untagged, jiraLabels, view, measure }: Props) {
  const labels = jiraLabels.map((l) => `"${l}"`).join(" or ");

  let text: string | null = null;
  if (view === "current" && untagged.current) {
    const { inSprint, committed, completed } = untagged.current;
    if (inSprint.n > 0) {
      text =
        `${fmt(inSprint, measure)} in this sprint ${inSprint.n === 1 ? "has" : "have"} no ${labels} label, ` +
        `so ${inSprint.n === 1 ? "it isn't" : "they aren't"} in either squad below ` +
        `(${fmt(committed, measure)} committed, ${fmt(completed, measure)} completed). ` +
        `The team-wide numbers above include them.`;
    }
  } else if (view === "history") {
    const committed = untagged.sprints.reduce((a, s) => a + (measure === "pts" ? s.committed.pts : s.committed.n), 0);
    const completed = untagged.sprints.reduce((a, s) => a + (measure === "pts" ? s.completed.pts : s.completed.n), 0);
    if (committed > 0 || completed > 0) {
      const u = measure === "pts" ? "pts" : "issues";
      text =
        `Across these sprints, ${committed} committed and ${completed} completed ${u} have no ${labels} label, ` +
        `so they aren't in either squad below. The team-wide chart above includes them.`;
    }
  }

  if (!text) return null;

  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
      <Icon icon="tag" className="w-3.5 h-3.5 mt-0.5 shrink-0" />
      <p>{text}</p>
    </div>
  );
}
