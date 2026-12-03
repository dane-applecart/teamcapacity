/**
 * Every team in the team picker. This file is plain data with no imports so
 * both the server APIs and the client picker can read it. To add a team, add a row.
 */
export type TeamMode = "scrum" | "kanban";

export const TEAM_DIRECTORY = [
  // Scrum
  { key: "connectors", label: "Connectors", projectKey: "CONN", boardId: 289, mode: "scrum" },
  { key: "ecologists", label: "Ecologists", projectKey: "ECO", boardId: 286, mode: "scrum" },
  { key: "tractors", label: "Tractors", projectKey: "TRC", boardId: 290, mode: "scrum" },
  { key: "catalysts", label: "Catalysts", projectKey: "CATA", boardId: 284, mode: "scrum" },
  { key: "dmi", label: "DMI", projectKey: "IO", boardId: 291, mode: "scrum" },
  { key: "dmn", label: "Decision-Maker Networks", projectKey: "DMN", boardId: 211, mode: "scrum" },
  { key: "research-tools", label: "Research Tools", projectKey: "RT", boardId: 212, mode: "scrum" },
  // Kanban
  { key: "dmi-media", label: "DMI Media", projectKey: "DMED", boardId: 292, mode: "kanban" },
  { key: "schrodingers-cat", label: "Schrödinger's Cat", projectKey: "SCHR", boardId: 298, mode: "kanban" },
  { key: "ux-ui", label: "UX/UI", projectKey: "AUX", boardId: 299, mode: "kanban" },
  { key: "bulldozers", label: "Bulldozers", projectKey: "CLD", boardId: 287, mode: "kanban" },
  { key: "orion", label: "Orion", projectKey: "ORION", boardId: 296, mode: "kanban" },
  { key: "eso", label: "Engineering Special Ops", projectKey: "ESO", boardId: 173, mode: "kanban" },
  { key: "partnerships", label: "Partnerships", projectKey: "PAR", boardId: 213, mode: "kanban" },
  { key: "it", label: "IT", projectKey: "ITECH", boardId: 295, mode: "kanban" },
  { key: "pmo", label: "PMO", projectKey: "OPS", boardId: 297, mode: "kanban" },
] as const satisfies readonly {
  key: string;
  label: string;
  projectKey: string;
  boardId: number;
  mode: TeamMode;
}[];

export type TeamKey = (typeof TEAM_DIRECTORY)[number]["key"];

/*
 * Hidden teams: these roll up into the Decision-Maker Networks superteam. To show
 * one again, add its row back above and its old board to PREVIOUS_BOARD_IDS.
 *   Archers     - projectKey ARC,  boardId 249, scrum, old board 34
 *   Astronomers - projectKey AST,  boardId 282, scrum, old board 92
 *   Data Loom   - projectKey DOOM, boardId 285, scrum, old board 136
 */

/**
 * Old team-managed boards, for teams moved to company-managed spaces. Sprints from
 * before the move still belong to the old board, so they count as the team's own.
 */
export const PREVIOUS_BOARD_IDS: Partial<Record<TeamKey, readonly number[]>> = {
  bulldozers: [94],
  catalysts: [86],
  connectors: [91],
  dmi: [89],
  "dmi-media": [87],
  ecologists: [90],
  orion: [85],
  "schrodingers-cat": [93],
  tractors: [88],
  "ux-ui": [133],
};
export type TeamDef = (typeof TEAM_DIRECTORY)[number];
