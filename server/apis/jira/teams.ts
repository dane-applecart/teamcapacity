import { z } from "@superblocksteam/sdk-api";
import { TEAM_DIRECTORY, type TeamKey, type TeamDef } from "./team-directory.js";
import { LOOKBACK_OPTIONS, DEFAULT_LOOKBACK, type Lookback } from "./lookback.js";

export type { TeamKey } from "./team-directory.js";

/** Jira Team Dashboard integration. */
export const JIRA_INTEGRATION_ID = "efecb9f6-40c0-45f8-ae17-5b43d01f4b3e";

/** Team config by key. Teams are listed in team-directory.ts. */
export const TEAMS = Object.fromEntries(TEAM_DIRECTORY.map((t) => [t.key, t])) as Record<TeamKey, TeamDef>;

export const TeamKeySchema = z.enum(
  TEAM_DIRECTORY.map((t) => t.key) as unknown as [TeamKey, ...TeamKey[]],
);

/**
 * Every team runs on the same iteration schedule: this board's sprints. This is the
 * old Connectors team-managed board, kept because it holds the full sprint calendar.
 */
export const ITERATION_CALENDAR_BOARD_ID = 91;

/** How many past iterations to include. Options live in lookback.ts. */
export const LookbackSchema = z
  .number()
  .int()
  .refine((n): n is Lookback => (LOOKBACK_OPTIONS as readonly number[]).includes(n), {
    message: `Look-back must be one of ${LOOKBACK_OPTIONS.join(", ")}`,
  })
  .default(DEFAULT_LOOKBACK);

export const TeamInfoSchema = z.object({
  key: z.string(),
  label: z.string(),
  boardId: z.number(),
  projectKey: z.string(),
});

export function teamInfo(key: TeamKey) {
  const t = TEAMS[key];
  return { key, label: t.label, boardId: t.boardId, projectKey: t.projectKey };
}
