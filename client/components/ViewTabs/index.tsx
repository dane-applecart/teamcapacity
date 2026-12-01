type ViewTabsProps<T extends string> = {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
};

export default function ViewTabs<T extends string>({ tabs, value, onChange }: ViewTabsProps<T>) {
  return (
    <div role="tablist" className="flex gap-5 border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          className={`text-sm font-semibold pb-2 -mb-px border-b-2 transition-colors ${
            value === t.id
              ? "border-chart-2 text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
