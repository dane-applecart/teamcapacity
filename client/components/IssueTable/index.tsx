import { useEffect, useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import StatusBadge from "@/components/StatusBadge";
import TablePagination from "@/components/TablePagination";
import { JIRA_BROWSE_URL } from "@/lib/teams";

type IssueInfo = { type: string; status: string; sp: number | null; summary: string };

type IssueTableProps = {
  title: string;
  keys: string[];
  issuesByKey: Record<string, IssueInfo>;
};

const PAGE_SIZE = 20;

export default function IssueTable({ title, keys, issuesByKey }: IssueTableProps) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [keys]);

  const totalPts = useMemo(() => keys.reduce((a, k) => a + (issuesByKey[k]?.sp ?? 0), 0), [keys, issuesByKey]);
  const totalPages = Math.ceil(keys.length / PAGE_SIZE);
  const pageKeys = useMemo(() => keys.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), [keys, page]);

  return (
    <div>
      <h3 className="text-sm font-semibold flex items-center gap-2">
        {title}
        <span className="text-muted-foreground font-normal text-xs">
          {keys.length} {keys.length === 1 ? "issue" : "issues"}
          {keys.length > 0 && ` · ${totalPts} pts`}
        </span>
      </h3>

      {keys.length === 0 ? (
        <p className="text-xs text-muted-foreground italic mt-2">None</p>
      ) : (
        <>
          <div className="border rounded-lg mt-2 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Key</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead className="w-[90px]">Type</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[60px] text-right">Pts</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageKeys.map((key) => {
                  const issue = issuesByKey[key];
                  return (
                    <TableRow key={key}>
                      <TableCell className="font-semibold">
                        <a
                          href={`${JIRA_BROWSE_URL}${key}`}
                          target="_blank"
                          rel="noreferrer"
                          className="underline-offset-4 hover:underline"
                        >
                          {key}
                        </a>
                      </TableCell>
                      <TableCell className="max-w-[360px] truncate text-xs" title={issue?.summary}>
                        {issue?.summary}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{issue?.type ?? "?"}</TableCell>
                      <TableCell>
                        <StatusBadge status={issue?.status ?? "Unknown"} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {issue?.sp ?? "–"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
