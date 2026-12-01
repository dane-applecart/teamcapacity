import TeamCard from "@/components/TeamCard";
import { TEAMS, type TeamKey } from "@/lib/teams";

const SORTED = [...TEAMS].sort((a, b) => a.label.localeCompare(b.label));

/** Directory of every active team. No live data, so it opens instantly. */
export default function Overview({ onOpenTeam }: { onOpenTeam: (key: TeamKey) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {SORTED.map((t) => (
        <TeamCard key={t.key} label={t.label} onOpen={() => onOpenTeam(t.key)} />
      ))}
    </div>
  );
}
