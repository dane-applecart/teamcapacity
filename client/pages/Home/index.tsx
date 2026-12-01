import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router";
import TeamPicker from "@/components/TeamPicker";
import LookbackPicker from "@/components/LookbackPicker";
import { Icon } from "@/components/ui/icon";
import { findTeam, type TeamKey } from "@/lib/teams";
import { parseLookback, DEFAULT_LOOKBACK, type Lookback } from "../../../server/apis/jira/lookback.js";
import Overview from "./Overview";
import TeamDashboard from "./TeamDashboard";

const APP_NAME = "Team Capacity Console";

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const team = findTeam(searchParams.get("team"));
  const lookback = parseLookback(searchParams.get("lookback"));

  const updateParam = useCallback(
    (name: string, value: string | null) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value == null) next.delete(name);
        else next.set(name, value);
        return next;
      });
    },
    [setSearchParams],
  );
  const selectTeam = useCallback((key: TeamKey | null) => updateParam("team", key), [updateParam]);
  const selectLookback = useCallback(
    (n: Lookback) => updateParam("lookback", n === DEFAULT_LOOKBACK ? null : String(n)),
    [updateParam],
  );

  useEffect(() => {
    const previous = document.title;
    document.title = team ? `${team.label} · ${APP_NAME}` : APP_NAME;
    return () => {
      document.title = previous;
    };
  }, [team]);

  useEffect(() => {
    document.querySelector("[data-scroll-root]")?.scrollTo({ top: 0 });
  }, [team?.key]);

  return (
    <div data-scroll-root className="h-full w-full overflow-auto p-8">
      <div className="max-w-5xl mx-auto w-full flex flex-col gap-6 pb-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {team ? (
              <button
                type="button"
                onClick={() => selectTeam(null)}
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
              >
                <Icon icon="arrow-left" className="w-3.5 h-3.5" />
                {APP_NAME} · All teams
              </button>
            ) : (
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{APP_NAME}</p>
            )}
            <h1 className="text-xl font-semibold">
              {team ? `${team.label} ${team.mode === "scrum" ? "velocity" : "flow"}` : "All teams"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {team ? `${team.mode === "scrum" ? "Scrum" : "Kanban"} · Live from Jira` : "Choose a team to see its dashboard"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {team && <LookbackPicker value={lookback} onChange={selectLookback} />}
            <TeamPicker value={team?.key ?? null} onChange={selectTeam} />
          </div>
        </header>

        {team ? (
          <TeamDashboard key={team.key} team={team} lookback={lookback} />
        ) : (
          <Overview onOpenTeam={selectTeam} />
        )}
      </div>
    </div>
  );
}
