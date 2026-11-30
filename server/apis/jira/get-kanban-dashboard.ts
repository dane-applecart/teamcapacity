import { api, z, jira } from "@superblocksteam/sdk-api";
import {
  JIRA_INTEGRATION_ID, TEAMS, TeamKeySchema, TeamInfoSchema, teamInfo, ITERATION_CALENDAR_BOARD_ID, LookbackSchema,
} from "./teams.js";
import {
  fetchBoardSprints, searchAllIssues, fetchStatusCategories, fetchStatusChangelogs,
} from "./jira-requests.js";
import {
  KanbanIssueSchema, KANBAN_ISSUE_FIELDS, KanbanDashboardSchema, iterationWindows, computeKanbanDashboard, movedToDoneAt,
} from "./kanban-metrics.js";
import { STABILITY_EXTRA_HISTORY, STABILITY_WINDOW } from "./stability.js";

export default api({
  name: "GetKanbanDashboard",
  description: "Throughput, cycle time, and WIP for a Kanban team",
  integrations: {
    jira_team_dashboard: jira(JIRA_INTEGRATION_ID),
  },
  input: z.object({ team: TeamKeySchema, lookback: LookbackSchema }),
  output: KanbanDashboardSchema.extend({ team: TeamInfoSchema }),
  async run(ctx, { team, lookback }) {
    const config = TEAMS[team];
    if (config.mode !== "kanban") throw new Error(`${config.label} is not a Kanban team.`);
    const jiraClient = ctx.integrations.jira_team_dashboard;

    // Iterations come from the shared sprint calendar. Earlier ones are loaded so the
    // first stability points have a full window behind them.
    const calendar = await fetchBoardSprints(jiraClient, ITERATION_CALENDAR_BOARD_ID);
    const windows = iterationWindows(calendar, lookback + STABILITY_EXTRA_HISTORY);
    if (!windows.length) {
      return {
        team: teamInfo(team),
        iterations: [],
        current: null,
        stability: { window: STABILITY_WINDOW, historyCount: 0, points: [] },
        cycleRecent: { avg_days: null, p85_days: null, sample_n: 0 },
        wip: [],
      };
    }
    const since = new Date(windows[0].from).toISOString().slice(0, 10);

    const project = `"${config.projectKey}"`;
    const [issues, statusCategory] = await Promise.all([
      searchAllIssues(
        jiraClient,
        `project = ${project} AND (statusCategoryChangedDate >= "${since}" OR resolved >= "${since}" OR created >= "${since}" OR statusCategory = "In Progress")`,
        KANBAN_ISSUE_FIELDS,
        KanbanIssueSchema,
        `Fetch ${config.label} issues`,
      ),
      fetchStatusCategories(jiraClient, config.projectKey),
    ]);

    // Status history is only needed for cycle time and WIP: in-progress issues and
    // issues finished in the visible iterations (not the extra earlier ones).
    const past = windows.filter((w) => !w.isCurrent);
    const visibleFrom = (past[Math.max(0, past.length - lookback)] ?? windows[0]).from;
    const needHistory = issues
      .filter((i) => {
        const cat = i.fields.status?.statusCategory.key;
        if (cat === "indeterminate") return true;
        const doneAt = movedToDoneAt(i);
        return !!doneAt && Date.parse(doneAt) >= visibleFrom;
      })
      .map((i) => i.id);
    const changelogs = await fetchStatusChangelogs(jiraClient, needHistory);

    return { team: teamInfo(team), ...computeKanbanDashboard(windows, lookback, issues, statusCategory, changelogs) };
  },
});
