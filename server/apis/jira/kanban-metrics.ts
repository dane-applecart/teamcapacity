import { z } from "@superblocksteam/sdk-api";
import type { Sprint, StatusChange } from "./jira-requests.js";
import { shortSprintName } from "./jira-requests.js";
import { StabilitySchema, computeStability, isFinished } from "./stability.js";

// Flow metrics for Kanban teams, grouped by the shared iteration schedule.

export const KanbanIssueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z.object({
    summary: z.string().nullable().optional(),
    issuetype: z
      .object({ name: z.string(), hierarchyLevel: z.number().optional(), subtask: z.boolean().optional() })
      .nullable()
      .optional(),
    status: z
      .object({ id: z.string(), name: z.string(), statusCategory: z.object({ key: z.string() }) })
      .nullable()
      .optional(),
    resolution: z.object({ name: z.string() }).nullable().optional(),
    created: z.string().nullable().optional(),
    resolutiondate: z.string().nullable().optional(),
    statuscategorychangedate: z.string().nullable().optional(),
  }),
});
export type KanbanIssue = z.infer<typeof KanbanIssueSchema>;

export const KANBAN_ISSUE_FIELDS = [
  "summary", "issuetype", "status", "resolution", "created", "resolutiondate", "statuscategorychangedate",
];

const IterationStatsSchema = z.object({
  name: z.string(),
  start: z.string(),
  end: z.string(),
  isCurrent: z.boolean(),
  finished_n: z.number(),
  created_n: z.number(),
  closed_n: z.number(),
  cycle_avg_days: z.number().nullable(),
  cycle_p85_days: z.number().nullable(),
  cycle_sample_n: z.number(),
});

export const KanbanDashboardSchema = z.object({
  iterations: z.array(IterationStatsSchema),
  current: IterationStatsSchema.nullable(),
  stability: StabilitySchema,
  /** Cycle time across the closed iterations shown, for context early in an iteration. */
  cycleRecent: z.object({
    avg_days: z.number().nullable(),
    p85_days: z.number().nullable(),
    sample_n: z.number(),
  }),
  wip: z.array(
    z.object({
      key: z.string(), summary: z.string(), type: z.string(), status: z.string(),
      daysInStatus: z.number(), daysSinceStart: z.number().nullable(),
    }),
  ),
});
export type KanbanDashboard = z.infer<typeof KanbanDashboardSchema>;

const DAY_MS = 86_400_000;
const round1 = (n: number) => Math.round(n * 10) / 10;

type Window = { sprint: Sprint; from: number; to: number; isCurrent: boolean };

/**
 * The last `count` closed iterations plus the active one. Each runs until the next one starts.
 * Pass more than the look-back to include earlier history for the stability score.
 */
export function iterationWindows(calendar: Sprint[], count: number): Window[] {
  const closed = calendar
    .filter((s) => s.state === "closed" && s.startDate)
    .sort((a, b) => Date.parse(a.startDate!) - Date.parse(b.startDate!));
  const active = calendar.find((s) => s.state === "active" && s.startDate) ?? null;
  const seq = [...closed.slice(-count), ...(active ? [active] : [])];
  const now = Date.now();
  return seq.map((s, i) => {
    const next = seq[i + 1];
    const to = next
      ? Date.parse(next.startDate!)
      : s === active
        ? now
        : Date.parse(s.completeDate ?? s.endDate ?? new Date(now).toISOString());
    return { sprint: s, from: Date.parse(s.startDate!), to, isCurrent: s === active };
  });
}

function stats(values: number[]) {
  if (!values.length) return { avg: null, p85: null };
  const sorted = [...values].sort((a, b) => a - b);
  const avg = sorted.reduce((a, v) => a + v, 0) / sorted.length;
  const p85 = sorted[Math.max(0, Math.ceil(0.85 * sorted.length) - 1)];
  return { avg: round1(avg), p85: round1(p85) };
}

/** Standard work items only: no epics or other parents, no subtasks. */
function isWorkItem(i: Pick<KanbanIssue, "fields">): boolean {
  const t = i.fields.issuetype;
  return !!t && !t.subtask && (t.hierarchyLevel ?? 0) === 0;
}

/**
 * When the issue moved into a Done-category status. Uses the status change date, not the
 * resolution date, because Jira can restamp resolution dates in bulk (e.g. after a
 * workflow change). Null when the issue is not currently Done.
 */
export function movedToDoneAt(i: Pick<KanbanIssue, "fields">): string | null {
  if (i.fields.status?.statusCategory.key !== "done") return null;
  return i.fields.statuscategorychangedate ?? i.fields.resolutiondate ?? null;
}

/** Moved to Done during the window and not resolved as Won't Do, Duplicate, etc. */
function finishedIn(issues: KanbanIssue[], w: Window): KanbanIssue[] {
  return issues.filter((i) => {
    const doneAt = movedToDoneAt(i);
    if (!doneAt) return false;
    const t = Date.parse(doneAt);
    return t >= w.from && t < w.to && isFinished(i.fields.resolution?.name, i.fields.status?.name);
  });
}

export function computeKanbanDashboard(
  windows: Window[],
  lookback: number,
  rawIssues: KanbanIssue[],
  statusCategory: Map<string, string>,
  changelogs: Map<string, StatusChange[]>,
): KanbanDashboard {
  const now = Date.now();
  const issues = rawIssues.filter(isWorkItem);

  const startedAt = (i: KanbanIssue): number | null => {
    const changes = (changelogs.get(i.id) ?? []).slice().sort((a, b) => a.at - b.at);
    const first = changes.find((c) => c.toId && statusCategory.get(c.toId) === "indeterminate");
    return first ? first.at : null;
  };

  const recentCycles: number[] = [];
  const pastWindows = windows.filter((w) => !w.isCurrent);
  const firstVisible = pastWindows[Math.max(0, pastWindows.length - lookback)];

  const all = windows.map((w) => {
    const inWindow = (iso: string | null | undefined) => {
      if (!iso) return false;
      const t = Date.parse(iso);
      return t >= w.from && t < w.to;
    };
    const closed = issues.filter(
      (i) => inWindow(movedToDoneAt(i)),
    );
    const finished = finishedIn(issues, w);
    const cycles = finished
      .map((i) => {
        const s = startedAt(i);
        return s == null ? null : Math.max(0, (Date.parse(movedToDoneAt(i)!) - s) / DAY_MS);
      })
      .filter((v): v is number => v != null);
    const visible = w.isCurrent || (firstVisible != null && w.from >= firstVisible.from);
    if (!w.isCurrent && visible) recentCycles.push(...cycles);
    const c = stats(cycles);
    return {
      visible,
      name: shortSprintName(w.sprint.name),
      start: (w.sprint.startDate ?? "").slice(0, 10),
      end: (w.sprint.endDate ?? "").slice(0, 10),
      isCurrent: w.isCurrent,
      finished_n: finished.length,
      created_n: issues.filter((i) => inWindow(i.fields.created)).length,
      closed_n: closed.length,
      cycle_avg_days: c.avg,
      cycle_p85_days: c.p85,
      cycle_sample_n: cycles.length,
    };
  });

  const wip = issues
    .filter((i) => i.fields.status?.statusCategory.key === "indeterminate")
    .map((i) => {
      const changes = (changelogs.get(i.id) ?? []).slice().sort((a, b) => a.at - b.at);
      const lastIntoCurrent = [...changes].reverse().find((c) => c.toId === i.fields.status?.id);
      const enteredStatus =
        lastIntoCurrent?.at ??
        Date.parse(i.fields.statuscategorychangedate ?? i.fields.created ?? new Date(now).toISOString());
      const started = startedAt(i);
      return {
        key: i.key,
        summary: i.fields.summary ?? "",
        type: i.fields.issuetype?.name ?? "Unknown",
        status: i.fields.status?.name ?? "Unknown",
        daysInStatus: round1(Math.max(0, (now - enteredStatus) / DAY_MS)),
        daysSinceStart: started == null ? null : round1(Math.max(0, (now - started) / DAY_MS)),
      };
    })
    .sort((a, b) => b.daysInStatus - a.daysInStatus);

  const stability = computeStability(
    all.filter((it) => !it.isCurrent).map((it) => ({ name: it.name, n: it.finished_n })),
    lookback,
  );
  const iterations = all.filter((it) => it.visible).map(({ visible: _v, ...it }) => it);

  const recent = stats(recentCycles);
  return {
    iterations,
    stability,
    current: iterations.find((it) => it.isCurrent) ?? null,
    cycleRecent: { avg_days: recent.avg, p85_days: recent.p85, sample_n: recentCycles.length },
    wip,
  };
}
