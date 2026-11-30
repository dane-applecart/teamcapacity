import { useMemo, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { TEAMS, type TeamDef, type TeamKey } from "@/lib/teams";

type TeamPickerProps = {
  /** Null on the overview, where no team is selected yet. */
  value: TeamKey | null;
  onChange: (team: TeamKey) => void;
};

const SORTED_TEAMS = [...TEAMS].sort((a, b) => a.label.localeCompare(b.label));

export default function TeamPicker({ value, onChange }: TeamPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const selected = TEAMS.find((t) => t.key === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? SORTED_TEAMS.filter((t) => t.label.toLowerCase().includes(q) || t.projectKey.toLowerCase().includes(q))
      : SORTED_TEAMS;
  }, [query]);

  const choose = (t: TeamDef) => {
    onChange(t.key);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.max(0, Math.min(filtered.length - 1, highlight + (e.key === "ArrowDown" ? 1 : -1)));
      setHighlight(next);
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && filtered[highlight]) {
      e.preventDefault();
      choose(filtered[highlight]);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setQuery("");
          setHighlight(Math.max(0, filtered.findIndex((t) => t.key === value)));
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Choose team"
          className="flex min-w-[240px] items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-xs hover:bg-accent transition-colors"
        >
          <span className="flex items-center gap-2 truncate">
            <Icon icon="users" className="w-4 h-4 text-muted-foreground" />
            {selected ? (
              <>
                <span className="font-semibold truncate">{selected.label}</span>
                <span className="text-xs text-muted-foreground">{selected.mode === "scrum" ? "Scrum" : "Kanban"}</span>
              </>
            ) : (
              <span className="text-muted-foreground">Jump to a team</span>
            )}
          </span>
          <Icon icon="chevrons-up-down" className="w-4 h-4 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0" onKeyDown={onKeyDown}>
        <div className="border-b border-border p-2">
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlight(0);
            }}
            placeholder="Search teams or project keys"
            className="h-8"
          />
        </div>
        <div ref={listRef} role="listbox" aria-label="Teams" className="max-h-[360px] overflow-y-auto p-1">
          {filtered.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">No teams match.</p>}
          {filtered.map((t, index) => {
            const isSelected = t.key === value;
            return (
              <button
                key={t.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-index={index}
                onMouseEnter={() => setHighlight(index)}
                onClick={() => choose(t)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                  index === highlight ? "bg-accent" : ""
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon icon="check" className={`w-4 h-4 shrink-0 ${isSelected ? "opacity-100" : "opacity-0"}`} />
                  <span className="truncate">{t.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                  <span>{t.mode === "scrum" ? "Scrum" : "Kanban"}</span>
                  <span className="w-10 text-right tabular-nums">{t.projectKey}</span>
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
