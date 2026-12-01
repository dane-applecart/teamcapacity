import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import StatusBadge from "@/components/StatusBadge";
import TablePagination from "@/components/TablePagination";
import { JIRA_BROWSE_URL } from "@/lib/teams";
import type { KanbanDashboard } from "../../../server/apis/jira/kanban-metrics.js";

const PAGE_SIZE = 20;
const AGING_DAYS = 14;

const fmtDays = (d: number | null) => (d == null ? "–" : d < 1 ? "<1d" : `${Math.round(d)}d`);

export default function WipTable({ wip }: { wip: KanbanDashboard["wip"] }) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [wip]);
  const totalPages = Math.ceil(wip.length / PAGE_SIZE);
  const rows = useMemo(() => wip.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), [wip, page]);
  const aging = wip.filter((w) => w.daysInStatus >= AGING_DAYS).length;

  return (
    <Card className="p-5 gap-0">
      <h2 className="text-base font-semibold">Work in progress</h2>
      <p className="text-sm text-muted-foreground mb-3">
        {wip.length} {wip.length === 1 ? "issue" : "issues"} in progress, longest in its status first.
        {aging > 0 && ` ${aging} ${aging === 1 ? "has" : "have"} been in the same status for ${AGING_DAYS}+ days.`}
      </p>

      {wip.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">Nothing in progress.</p>
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[90px]">Key</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead className="w-[80px]">Type</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[110px] text-right">In status</TableHead>
                  <TableHead className="w-[110px] text-right">Since started</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((w) => (
                  <TableRow key={w.key}>
                    <TableCell className="font-semibold">
                      <a
                        href={`${JIRA_BROWSE_URL}${w.key}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline-offset-4 hover:underline"
                      >
                        {w.key}
                      </a>
                    </TableCell>
                    <TableCell className="max-w-[360px] truncate text-xs" title={w.summary}>
                      {w.summary}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{w.type}</TableCell>
                    <TableCell>
                      <StatusBadge status={w.status} />
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${
                        w.daysInStatus >= AGING_DAYS ? "font-semibold text-chart-3" : ""
                      }`}
                    >
                      {fmtDays(w.daysInStatus)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {fmtDays(w.daysSinceStart)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </Card>
  );
}
