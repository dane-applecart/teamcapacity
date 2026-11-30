import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { BAND_LABEL, type stabilityTrend } from "./trend";

type TrendResult = NonNullable<ReturnType<typeof stabilityTrend>>;

const STYLE = {
  more: { label: "More stable", Icon: ArrowDownRight, className: "text-emerald-400" },
  less: { label: "Less stable", Icon: ArrowUpRight, className: "text-red-400" },
  same: { label: "No change", Icon: Minus, className: "text-muted-foreground" },
} as const;

export default function StabilityHeadline({ result }: { result: TrendResult }) {
  const { first, last, delta, trend } = result;
  const { label, Icon, className } = STYLE[trend];
  const pts = Math.abs(delta);

  return (
    <div>
      <div className={`flex items-center gap-1.5 text-lg font-semibold ${className}`}>
        <Icon className="h-5 w-5" />
        {label}
      </div>
      <p className="text-sm text-muted-foreground">
        Variation went from <span className="text-foreground font-medium">{first.cv}%</span> in {first.name} to{" "}
        <span className="text-foreground font-medium">{last.cv}%</span> in {last.name}
        {pts < 0.05 ? "" : ` (${delta > 0 ? "+" : "−"}${pts} pts)`}.
        {" "}Now {BAND_LABEL[last.band!].toLowerCase()}.
      </p>
    </div>
  );
}
