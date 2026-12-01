import type { TeamKey } from "./team-directory.js";

/**
 * Teams split into squads by a Jira label. Each squad gets its own breakout
 * under the team-wide views. Issues with none of a team's squad labels stay in
 * the team totals and are reported as untagged.
 */
export type SquadDef = { key: string; label: string; jiraLabel: string };

export const TEAM_SQUADS: Partial<Record<TeamKey, readonly SquadDef[]>> = {
  dmi: [
    { key: "fs", label: "Full Stack", jiraLabel: "dmi-fs" },
    { key: "de", label: "Data Engineering", jiraLabel: "dmi-de" },
  ],
};
