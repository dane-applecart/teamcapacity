import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";

type TeamCardProps = {
  label: string;
  onOpen: () => void;
};

/** One team in the overview directory. Name only; opens the team's full view. */
export default function TeamCard({ label, onOpen }: TeamCardProps) {
  return (
    <Card className="p-0 transition-colors hover:bg-accent/40">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="font-semibold truncate">{label}</span>
        <Icon icon="chevron-right" className="w-4 h-4 text-muted-foreground shrink-0" />
      </button>
    </Card>
  );
}
