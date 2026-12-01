import { z, type JiraClient } from "@superblocksteam/sdk-api";

// Shared Jira calls used by the Scrum and Kanban dashboard APIs.

export const SprintSchema = z.object({
  id: z.number(),
  name: z.string(),
  state: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  completeDate: z.string().optional(),
  originBoardId: z.number().optional(),
});
export type Sprint = z.infer<typeof SprintSchema>;

const SprintPageSchema = z.object({
  values: z.array(SprintSchema),
  isLast: z.boolean().optional(),
});
type SprintPage = z.infer<typeof SprintPageSchema>;

/** "2026 Q4.02 (Connectors)" -> "Q4.02" */
export function shortSprintName(name: string): string {
  return name.replace(/^\d{4}\s+/, "").replace(/\s*\([^)]*\)\s*$/, "");
}

/**
 * All active and closed sprints on a board, across every page. A board can also
 * list other boards' sprints when issues are shared, so only the board's own
 * sprints are kept (unless that would leave none). `previousBoardIds` also counts
 * sprints from a team's old board as its own, e.g. after a space migration.
 */
export async function fetchBoardSprints(
  jira: JiraClient,
  boardId: number,
  previousBoardIds: readonly number[] = [],
): Promise<Sprint[]> {
  const ownBoards = new Set([boardId, ...previousBoardIds]);
  const all: Sprint[] = [];
  let startAt = 0;
  for (let pageNo = 1; pageNo <= 20; pageNo++) {
    const page: SprintPage = await jira.apiRequest(
      {
        method: "GET",
        path: `/rest/agile/1.0/board/${boardId}/sprint`,
        params: { state: "active,closed", maxResults: "50", startAt: String(startAt) },
      },
      { response: SprintPageSchema },
      { label: `Fetch sprints for board ${boardId}` },
    );
    all.push(...page.values);
    if (page.isLast !== false || page.values.length === 0) break;
    startAt += page.values.length;
  }
  const own = all.filter((s) => s.originBoardId == null || ownBoards.has(s.originBoardId));
  return own.length ? own : all;
}

/** Run a JQL search and follow nextPageToken until every issue is loaded. */
export async function searchAllIssues<T extends z.ZodTypeAny>(
  jira: JiraClient,
  jql: string,
  fields: string[],
  issueSchema: T,
  label: string,
): Promise<z.infer<T>[]> {
  const PageSchema = z.object({
    issues: z.array(issueSchema),
    nextPageToken: z.string().nullable().optional(),
  });
  type Page = z.infer<typeof PageSchema>;

  const all: z.infer<T>[] = [];
  let token: string | undefined;
  for (let pageNo = 1; pageNo <= 20; pageNo++) {
    const params: Record<string, string> = { jql, fields: fields.join(","), maxResults: "100" };
    if (token) params.nextPageToken = token;
    const page: Page = await jira.apiRequest(
      { method: "GET", path: "/rest/api/3/search/jql", params },
      { response: PageSchema },
      { label: pageNo === 1 ? label : `${label} (page ${pageNo})` },
    );
    all.push(...(page.issues as z.infer<T>[]));
    if (!page.nextPageToken) break;
    token = page.nextPageToken;
  }
  return all;
}

const ProjectStatusesSchema = z.array(
  z.object({
    statuses: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        statusCategory: z.object({ key: z.string() }),
      }),
    ),
  }),
);
type ProjectStatuses = z.infer<typeof ProjectStatusesSchema>;

/** Status ID -> status category key ("new", "indeterminate", or "done"). */
export async function fetchStatusCategories(
  jira: JiraClient,
  projectKey: string,
): Promise<Map<string, string>> {
  const byType: ProjectStatuses = await jira.apiRequest(
    { method: "GET", path: `/rest/api/3/project/${encodeURIComponent(projectKey)}/statuses` },
    { response: ProjectStatusesSchema },
    { label: `Fetch ${projectKey} statuses` },
  );
  const map = new Map<string, string>();
  for (const t of byType) for (const s of t.statuses) map.set(s.id, s.statusCategory.key);
  return map;
}

export type StatusChange = { at: number; fromId: string | null; toId: string | null };

const ChangelogPageSchema = z.object({
  issueChangeLogs: z.array(
    z.object({
      issueId: z.string(),
      changeHistories: z
        .array(
          z.object({
            created: z.union([z.number(), z.string()]),
            items: z.array(
              z.object({
                field: z.string().optional(),
                fieldId: z.string().optional(),
                from: z.string().nullable().optional(),
                to: z.string().nullable().optional(),
              }),
            ),
          }),
        )
        .optional(),
    }),
  ),
  nextPageToken: z.string().nullable().optional(),
});
type ChangelogPage = z.infer<typeof ChangelogPageSchema>;

/** Status changes per issue ID, from Jira's bulk changelog endpoint (read-only). */
export async function fetchStatusChangelogs(
  jira: JiraClient,
  issueIds: string[],
): Promise<Map<string, StatusChange[]>> {
  const result = new Map<string, StatusChange[]>();
  for (let i = 0; i < issueIds.length; i += 100) {
    const chunk = issueIds.slice(i, i + 100);
    let token: string | undefined;
    for (let pageNo = 1; pageNo <= 20; pageNo++) {
      const page: ChangelogPage = await jira.apiRequest(
        {
          method: "POST",
          path: "/rest/api/3/changelog/bulkfetch",
          body: { issueIdsOrKeys: chunk, fieldIds: ["status"], maxResults: 1000, nextPageToken: token },
        },
        { response: ChangelogPageSchema },
        { label: "Fetch status history" },
      );
      for (const log of page.issueChangeLogs) {
        const list = result.get(log.issueId) ?? [];
        for (const h of log.changeHistories ?? []) {
          const at = typeof h.created === "number" ? h.created : Date.parse(h.created);
          for (const item of h.items) {
            if ((item.fieldId ?? item.field) !== "status") continue;
            list.push({ at, fromId: item.from ?? null, toId: item.to ?? null });
          }
        }
        result.set(log.issueId, list);
      }
      if (!page.nextPageToken) break;
      token = page.nextPageToken;
    }
  }
  return result;
}
