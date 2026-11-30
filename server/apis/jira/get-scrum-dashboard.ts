import { api, z, jira } from "@superblocksteam/sdk-api";
import {
  JIRA_INTEGRATION_ID, TEAMS, TeamKeySchema, TeamInfoSchema, teamInfo, LookbackSchema,
} from "./teams.js";
import { fetchBoardSprints, searchAllIssues } from "./jira-requests.js";
import {
  ScrumIssueSchema,
  SCRUM_ISSUE_FIELDS,
  ScrumDashboardSchema,
  pickRelevantSprints,
  computeScrumDashboard,
} from "./scrum-metrics.js";
import { TEAM_SQUADS } from "./squads.js";
import { PREVIOUS_BOARD_IDS } from "./team-directory.js";

export default api({
  name: "GetScrumDashboard",
  description: "Sprint velocity and burndown for a Scrum team from Jira, with squad breakouts where configured",
  integrations: {
    jira_team_dashboard: jira(JIRA_INTEGRATION_ID),
  },
  input: z.object({ team: TeamKeySchema, lookback: LookbackSchema }),
  output: ScrumDashboardSchema.extend({ team: TeamInfoSchema }),
  async run(ctx, { team, lookback }) {
    const config = TEAMS[team];
    if (config.mode !== "scrum") throw new Error(`${config.label} is not a Scrum team.`);
    const jiraClient = ctx.integrations.jira_team_dashboard;

    const sprints = await fetchBoardSprints(jiraClient, config.boardId, PREVIOUS_BOARD_IDS[team] ?? []);
    const { chain } = pickRelevantSprints(sprints, lookback);

    const issues = chain.length
      ? await searchAllIssues(
          jiraClient,
          `project = "${config.projectKey}" AND sprint in (${chain.map((s) => s.id).join(",")})`,
          SCRUM_ISSUE_FIELDS,
          ScrumIssueSchema,
          `Fetch ${config.label} sprint issues`,
        )
      : [];

    return { team: teamInfo(team), ...computeScrumDashboard(sprints, issues, lookback, TEAM_SQUADS[team] ?? []) };
  },
});
