type Props = {
  label: string;
  jiraLabel: string;
};

/** Divider and heading that starts one squad's breakout. */
export default function SquadHeading({ label, jiraLabel }: Props) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <h3 className="text-sm font-semibold whitespace-nowrap">{label}</h3>
      <span className="text-xs text-muted-foreground whitespace-nowrap">label: {jiraLabel}</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}
