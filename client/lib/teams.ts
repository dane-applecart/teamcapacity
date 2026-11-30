import { TEAM_DIRECTORY, type TeamKey, type TeamMode, type TeamDef } from "../../server/apis/jira/team-directory.js";

export type { TeamKey, TeamMode, TeamDef };

/** Every team in the picker. Teams are listed in server/apis/jira/team-directory.ts. */
export const TEAMS: readonly TeamDef[] = TEAM_DIRECTORY;

/** The team for a `?team=` value, or null for the all-teams overview. */
export function findTeam(key: string | null): TeamDef | null {
  return TEAMS.find((t) => t.key === key) ?? null;
}

export const JIRA_BROWSE_URL = "https://applecart.atlassian.net/browse/";

export function errorMessage(error: unknown): string {
  return error && typeof error === "object" && "message" in error
    ? String((error as { message: unknown }).message)
    : String(error);
}
