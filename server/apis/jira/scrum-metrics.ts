import { z } from "@superblocksteam/sdk-api";
import type { Sprint } from "./jira-requests.js";
import { shortSprintName } from "./jira-requests.js";
import { StabilitySchema, STABILITY_EXTRA_HISTORY, computeStability, isFinished } from "./stability.js";
import type { SquadDef } from "./squads.js";

// Sprint metrics for Scrum teams: committed / completed / carried in / burndown.
// Ported from the original con-velocity transform.js.

const IssueSprintSchema = z.object({ name: z.string() });

export const ScrumIssueSchema = z.object({
  key: z.string(),
  fields: z.object({
    summary: z.string().nullable().optional(),
    issuetype: z.object({ name: z.string(), subtask: z.boolean().optional() }).nullable().optional(),
    status: z
      .object({ name: z.string(), statusCategory: z.object({ key: z.string() }).nullable().optional() })
      .nullable()
      .optional(),
    resolution: z.object({ name: z.string() }).nullable().optional(),
    created: z.string().nullable().optional(),
    resolutiondate: z.string().nullable().optional(),
    statuscategorychangedate: z.string().nullable().optional(),
    customfield_10016: z.number().nullable().optional(), // Story point estimate
    customfield_10020: z.array(IssueSprintSchema).nullable().optional(), // Sprints the issue has been in
    labels: z.array(z.string()).nullable().optional(),
  }),
});
export type ScrumIssue = z.infer<typeof ScrumIssueSchema>;

export const SCRUM_ISSUE_FIELDS = [
  "summary", "issuetype", "status", "resolution", "created", "resolutiondate", "statuscategorychangedate", "customfield_10016", "customfield_10020",
  "labels",
];

const SprintMetricsSchema = z.object({
  committed_n: z.number(), committed_pts: z.number(),
  completed_n: z.number(), completed_pts: z.number(),
  carried_n: z.number(), carried_pts: z.number(), carried_keys: z.array(z.string()),
  added_n: z.number(), added_pts: z.number(),
  done_added_n: z.number(), done_added_pts: z.number(),
  done_planned_n: z.number(), done_planned_pts: z.number(),
  unestimated_completed: z.number(),
  committedKeys: z.array(z.string()), completedKeys: z.array(z.string()),
});

const SprintRowSchema = z.object({ name: z.string(), start: z.string(), end: z.string(), con: SprintMetricsSchema });

const CurrentSchema = z
  .object({
    name: z.string(), start: z.string(), end: z.string(),
    committed: z.array(z.string()), completed: z.array(z.string()), carried: z.array(z.string()),
  })
  .nullable();

const BurndownSchema = z
  .object({
    dates: z.array(z.string()), todayIndex: z.number(),
    initial_pts: z.number(), initial_n: z.number(),
    remaining_pts: z.array(z.number().nullable()), remaining_n: z.array(z.number().nullable()),
    scope_pts: z.array(z.number()), scope_n: z.array(z.number()),
  })
  .nullable();

const SquadBreakoutSchema = z.object({
  key: z.string(),
  label: z.string(),
  jiraLabel: z.string(),
  sprints: z.array(SprintRowSchema),
  current: CurrentSchema,
  burndown: BurndownSchema,
  stability: StabilitySchema,
});
export type SquadBreakout = z.infer<typeof SquadBreakoutSchema>;

const CountPairSchema = z.object({ n: z.number(), pts: z.number() });

const UntaggedSchema = z.object({
  /** Untagged issues in the active sprint, by category. Null when no sprint is active. */
  current: z
    .object({ inSprint: CountPairSchema, committed: CountPairSchema, completed: CountPairSchema, carried: CountPairSchema })
    .nullable(),
  /** Untagged committed and completed counts for each visible closed sprint. */
  sprints: z.array(z.object({ name: z.string(), committed: CountPairSchema, completed: CountPairSchema })),
});
export type Untagged = z.infer<typeof UntaggedSchema>;

export const ScrumDashboardSchema = z.object({
  sprints: z.array(z.object({ name: z.string(), start: z.string(), end: z.string(), con: SprintMetricsSchema })),
  issuesByKey: z.record(
    z.string(),
    z.object({ type: z.string(), status: z.string(), sp: z.number().nullable(), summary: z.string() }),
  ),
  current: CurrentSchema,
  burndown: BurndownSchema,
  stability: StabilitySchema,
  /** Per-squad breakouts, for teams split by label (see squads.ts). Empty for other teams. */
  squads: z.array(SquadBreakoutSchema),
  /** Issues with none of the team's squad labels. Null for teams without squads. */
  untagged: UntaggedSchema.nullable(),
  /** Facts the UI uses to explain stale or thin sprint data. */
  health: z.object({
    closedSprintCount: z.number(),
    lastClosedName: z.string().nullable(),
    lastClosedEnd: z.string().nullable(),
    activeOverdueDays: z.number().nullable(),
  }),
});

export type ScrumDashboard = z.infer<typeof ScrumDashboardSchema>;

type Item = {
  key: string; summary: string; type: string; status: string; resolution: string | null; subtask: boolean;
  created: string; doneAt: string | null; sp: number | null; sprints: string[]; labels: string[];
};

const sumPts = (arr: Item[]) => arr.reduce((a, i) => a + (i.sp ?? 0), 0);

/**
 * When the issue moved into a Done-category status. Uses the status change date, not the
 * resolution date, because Jira can restamp resolution dates in bulk (e.g. after a
 * workflow change). Null when the issue is not currently in a Done-category status.
 */
function movedToDoneAt(n: ScrumIssue): string | null {
  const cat = n.fields.status?.statusCategory?.key;
  if (cat != null && cat !== "done") return null;
  if (cat == null && !n.fields.resolutiondate) return null;
  return n.fields.statuscategorychangedate ?? n.fields.resolutiondate ?? null;
}

function normalize(issues: ScrumIssue[]): Item[] {
  return issues
    .map((n) => ({
      key: n.key,
      summary: n.fields.summary ?? "",
      type: n.fields.issuetype?.name ?? "Unknown",
      status: n.fields.status?.name ?? "Unknown",
      resolution: n.fields.resolution?.name ?? null,
      subtask: n.fields.issuetype?.subtask ?? false,
      created: n.fields.created ?? "",
      doneAt: movedToDoneAt(n),
      sp: n.fields.customfield_10016 ?? null,
      sprints: (n.fields.customfield_10020 ?? []).map((s) => s.name),
      labels: (n.fields.labels ?? []).map((l) => l.toLowerCase()),
    }))
    .filter((i) => i.type !== "Epic"); // tracking containers, not delivery items
}

/**
 * Active sprint, the last `lookback` closed sprints (`recent`), earlier sprints for the
 * stability score (`history`), and the closed sprint before those (for carry-in).
 */
export function pickRelevantSprints(all: Sprint[], lookback: number) {
  const closed = all
    .filter((s) => s.state === "closed" && s.startDate)
    .sort((a, b) => Date.parse(a.startDate!) - Date.parse(b.startDate!));
  const active = all.find((s) => s.state === "active" && s.startDate && s.endDate) ?? null;
  const recent = closed.slice(-lookback);
  const history = closed.slice(-(lookback + STABILITY_EXTRA_HISTORY));
  const idx = closed.findIndex((s) => s.id === history[0]?.id);
  const prevBeforeHistory = idx > 0 ? closed[idx - 1] : null;
  const chain = [...(prevBeforeHistory ? [prevBeforeHistory] : []), ...history, ...(active ? [active] : [])];
  return { active, recent, history, chain, closed };
}

function categorize(items: Item[], sprint: Sprint, prev: Sprint | null, resolvedIn: Map<string, string>) {
  const start = Date.parse(sprint.startDate!);
  const complete = sprint.completeDate ? Date.parse(sprint.completeDate) : Date.now();
  const inSprint = items.filter((i) => i.sprints.includes(sprint.name));
  const committed = inSprint.filter((i) => Date.parse(i.created) < start);
  const added = inSprint.filter((i) => Date.parse(i.created) >= start);

  const completed: Item[] = [];
  for (const i of inSprint) {
    if (resolvedIn.has(i.key) || !i.doneAt) continue;
    const r = Date.parse(i.doneAt);
    if (r >= start && r <= complete) {
      completed.push(i);
      resolvedIn.set(i.key, sprint.name); // each issue counts as completed in one sprint only
    }
  }

  const carried = prev
    ? inSprint.filter((i) => {
        if (!i.sprints.includes(prev.name)) return false;
        const doneIn = resolvedIn.get(i.key);
        return doneIn !== prev.name && (doneIn == null || doneIn === sprint.name);
      })
    : [];

  const addedKeys = new Set(added.map((i) => i.key));
  const doneAdded = completed.filter((i) => addedKeys.has(i.key));
  const donePlanned = completed.filter((i) => !addedKeys.has(i.key));
  const finished = completed.filter((i) => !i.subtask && isFinished(i.resolution, i.status));

  return {
    committed_n: committed.length, committed_pts: sumPts(committed), committedKeys: committed.map((i) => i.key),
    completed_n: completed.length, completed_pts: sumPts(completed), completedKeys: completed.map((i) => i.key),
    carried_n: carried.length, carried_pts: sumPts(carried), carried_keys: carried.map((i) => i.key),
    added_n: added.length, added_pts: sumPts(added),
    done_added_n: doneAdded.length, done_added_pts: sumPts(doneAdded),
    done_planned_n: donePlanned.length, done_planned_pts: sumPts(donePlanned),
    unestimated_completed: completed.filter((i) => i.sp == null).length,
    /** Same rule as Kanban throughput: no subtasks, no Won't Do or Duplicate. */
    finished_n: finished.length,
    // Internal key lists, used to split the team's results by squad. Not returned.
    inSprintKeys: inSprint.map((i) => i.key),
    addedKeys: added.map((i) => i.key),
    finishedKeys: finished.map((i) => i.key),
  };
}

function burndown(items: Item[], sprint: Sprint) {
  const start = new Date(sprint.startDate!);
  const end = new Date(sprint.endDate!);
  const now = Date.now();
  const inSprint = items.filter((i) => i.sprints.includes(sprint.name));
  const initial = inSprint.filter((i) => Date.parse(i.created) < start.getTime());

  const dates: Date[] = [];
  for (const d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= end; d.setDate(d.getDate() + 1)) {
    dates.push(new Date(d));
  }

  const scope_pts: number[] = [], scope_n: number[] = [];
  const remaining_pts: (number | null)[] = [], remaining_n: (number | null)[] = [];
  let todayIndex = 0;
  dates.forEach((d, idx) => {
    const cutoff = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
    const scope = inSprint.filter((i) => Date.parse(i.created) <= cutoff);
    scope_pts.push(sumPts(scope));
    scope_n.push(scope.length);
    if (cutoff <= now || idx === 0) {
      const done = scope.filter((i) => i.doneAt && Date.parse(i.doneAt) <= cutoff);
      remaining_pts.push(sumPts(scope) - sumPts(done));
      remaining_n.push(scope.length - done.length);
      todayIndex = idx;
    } else {
      remaining_pts.push(null);
      remaining_n.push(null);
    }
  });

  return {
    dates: dates.map((d) => d.toISOString().slice(0, 10)),
    todayIndex, initial_pts: sumPts(initial), initial_n: initial.length,
    remaining_pts, remaining_n, scope_pts, scope_n,
  };
}

/** Sprint metrics for each sprint in the chain, oldest first. Each issue counts as completed once. */
function categorizeChain(items: Item[], chain: Sprint[]) {
  const resolvedIn = new Map<string, string>();
  const perSprint = new Map<number, ReturnType<typeof categorize>>();
  chain.forEach((s, i) => perSprint.set(s.id, categorize(items, s, i > 0 ? chain[i - 1] : null, resolvedIn)));
  return perSprint;
}

function stabilityFor(history: Sprint[], perSprint: Map<number, ReturnType<typeof categorize>>, lookback: number) {
  return computeStability(
    history.map((s) => ({ name: shortSprintName(s.name), n: perSprint.get(s.id)!.finished_n })),
    lookback,
  );
}

type Metrics = ReturnType<typeof categorize>;

/**
 * The team's sprint metrics, limited to the issues `keep` accepts. Uses the team's own
 * results (including which sprint each issue was completed in), so a squad is counted
 * exactly the way the team is.
 */
function subsetMetrics(m: Metrics, keep: (key: string) => boolean, byKey: Map<string, Item>): Metrics {
  const pts = (keys: string[]) => keys.reduce((a, k) => a + (byKey.get(k)?.sp ?? 0), 0);
  const committed = m.committedKeys.filter(keep);
  const completed = m.completedKeys.filter(keep);
  const carried = m.carried_keys.filter(keep);
  const added = m.addedKeys.filter(keep);
  const addedSet = new Set(added);
  const doneAdded = completed.filter((k) => addedSet.has(k));
  const donePlanned = completed.filter((k) => !addedSet.has(k));
  const finished = m.finishedKeys.filter(keep);
  return {
    committed_n: committed.length, committed_pts: pts(committed), committedKeys: committed,
    completed_n: completed.length, completed_pts: pts(completed), completedKeys: completed,
    carried_n: carried.length, carried_pts: pts(carried), carried_keys: carried,
    added_n: added.length, added_pts: pts(added),
    done_added_n: doneAdded.length, done_added_pts: pts(doneAdded),
    done_planned_n: donePlanned.length, done_planned_pts: pts(donePlanned),
    unestimated_completed: completed.filter((k) => byKey.get(k)?.sp == null).length,
    finished_n: finished.length,
    inSprintKeys: m.inSprintKeys.filter(keep),
    addedKeys: added,
    finishedKeys: finished,
  };
}

/** Strip the internal key lists before returning sprint metrics. */
function publicMetrics({ finished_n: _f, inSprintKeys: _i, addedKeys: _a, finishedKeys: _k, ...con }: Metrics) {
  return con;
}

function sprintRows(recent: Sprint[], metricsFor: (s: Sprint) => Metrics) {
  return recent.map((s) => ({
    name: shortSprintName(s.name),
    start: (s.startDate ?? "").slice(0, 10),
    end: (s.endDate ?? "").slice(0, 10),
    con: publicMetrics(metricsFor(s)),
  }));
}

function currentOf(active: Sprint | null, m: Metrics | null) {
  return active && m
    ? {
        name: shortSprintName(active.name),
        start: (active.startDate ?? "").slice(0, 10),
        end: (active.endDate ?? "").slice(0, 10),
        committed: m.committedKeys,
        completed: m.completedKeys,
        carried: m.carried_keys,
      }
    : null;
}

/**
 * Which squad each issue belongs to, by label. An issue with more than one squad
 * label goes to the first squad listed, so no issue is counted twice.
 */
function squadOf(items: Item[], squads: readonly SquadDef[]) {
  const owner = new Map<string, string>();
  for (const i of items) {
    const s = squads.find((sq) => i.labels.includes(sq.jiraLabel.toLowerCase()));
    if (s) owner.set(i.key, s.key);
  }
  return owner;
}

export function computeScrumDashboard(
  sprints: Sprint[],
  issues: ScrumIssue[],
  lookback: number,
  squads: readonly SquadDef[] = [],
): z.infer<typeof ScrumDashboardSchema> {
  const items = normalize(issues);
  const { active, recent, history, chain, closed } = pickRelevantSprints(sprints, lookback);

  const perSprint = categorizeChain(items, chain);

  const issuesByKey: z.infer<typeof ScrumDashboardSchema>["issuesByKey"] = {};
  for (const i of items) issuesByKey[i.key] = { type: i.type, status: i.status, sp: i.sp, summary: i.summary };

  const stability = stabilityFor(history, perSprint, lookback);

  const activeData = active ? perSprint.get(active.id)! : null;
  const lastClosed = closed[closed.length - 1] ?? null;
  const overdueMs = active?.endDate ? Date.now() - Date.parse(active.endDate) : 0;

  // Squad breakouts: the team's results, split by label.
  const byKey = new Map(items.map((i) => [i.key, i]));
  const owner = squadOf(items, squads);
  const squadBreakouts = squads.map((sq) => {
    const keep = (k: string) => owner.get(k) === sq.key;
    const sub = (s: Sprint) => subsetMetrics(perSprint.get(s.id)!, keep, byKey);
    return {
      key: sq.key,
      label: sq.label,
      jiraLabel: sq.jiraLabel,
      sprints: sprintRows(recent, sub),
      current: currentOf(active, active ? sub(active) : null),
      burndown: active ? burndown(items.filter((i) => keep(i.key)), active) : null,
      stability: computeStability(
        history.map((s) => ({ name: shortSprintName(s.name), n: sub(s).finished_n })),
        lookback,
      ),
    };
  });

  const untaggedKeep = (k: string) => !owner.has(k);
  const pair = (keys: string[]) => ({ n: keys.length, pts: keys.reduce((a, k) => a + (byKey.get(k)?.sp ?? 0), 0) });
  const untagged = squads.length
    ? {
        current: active
          ? (() => {
              const m = subsetMetrics(perSprint.get(active.id)!, untaggedKeep, byKey);
              return {
                inSprint: pair(m.inSprintKeys),
                committed: pair(m.committedKeys),
                completed: pair(m.completedKeys),
                carried: pair(m.carried_keys),
              };
            })()
          : null,
        sprints: recent.map((s) => {
          const m = subsetMetrics(perSprint.get(s.id)!, untaggedKeep, byKey);
          return { name: shortSprintName(s.name), committed: pair(m.committedKeys), completed: pair(m.completedKeys) };
        }),
      }
    : null;

  return {
    health: {
      closedSprintCount: closed.length,
      lastClosedName: lastClosed ? shortSprintName(lastClosed.name) : null,
      lastClosedEnd: lastClosed ? (lastClosed.completeDate ?? lastClosed.endDate ?? "").slice(0, 10) || null : null,
      activeOverdueDays: overdueMs > 86_400_000 ? Math.floor(overdueMs / 86_400_000) : null,
    },
    sprints: sprintRows(recent, (s) => perSprint.get(s.id)!),
    stability,
    squads: squadBreakouts,
    untagged,
    issuesByKey,
    current: currentOf(active, activeData),
    burndown: active ? burndown(items, active) : null,
  };
}
