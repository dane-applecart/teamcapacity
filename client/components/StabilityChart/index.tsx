import { useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceArea, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/card";
import DataNotice from "@/components/DataNotice";
import type { Stability } from "../../../server/apis/jira/stability.js";
import { STEADY_MAX, VARIABLE_MAX } from "../../../server/apis/jira/stability.js";
import StabilityHeadline from "./StabilityHeadline";
import StabilityTooltip from "./StabilityTooltip";
import { BAND_COLOR, BAND_LABEL, outliers, scored, stabilityTrend } from "./trend";

const LINE = "oklch(0.80 0.05 250)";

type Props = {
  stability: Stability;
  unit: "iteration" | "sprint";
  /** Heading override, e.g. for a squad breakout. */
  title?: string;
};

export default function StabilityChart({ stability, unit, title = "Throughput Stability" }: Props) {
  const { points, window, historyCount } = stability;
  const scoredPoints = scored(points);
  const trend = useMemo(() => stabilityTrend(points), [points]);
  const flagged = useMemo(() => outliers(points), [points]);
  const yMax = Math.max(75, Math.ceil(Math.max(0, ...scoredPoints.map((p) => p.cv)) / 25) * 25);

  const header = (
    <div className="mb-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-xs text-muted-foreground">
        How much the finished-issue count varied over each {unit} and the {window - 1} before it. Lower is steadier.
      </p>
    </div>
  );

  if (!trend) {
    const need = window + 1;
    return (
      <Card className="p-5">
        {header}
        <DataNotice
          messages={[
            `Not enough history yet. The trend needs at least ${need} past ${unit}s with finished work, and there ${historyCount === 1 ? "is" : "are"} ${historyCount} so far.`,
          ]}
        />
      </Card>
    );
  }

  const unscored = points.length - scoredPoints.length;

  return (
    <Card className="p-5">
      {header}
      <StabilityHeadline result={trend} />

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground mt-3 mb-2">
        {(["steady", "variable", "unstable"] as const).map((b) => (
          <div key={b} className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm opacity-60" style={{ background: BAND_COLOR[b] }} />
            {BAND_LABEL[b]}{" "}
            {b === "steady" ? `under ${STEADY_MAX}%` : b === "variable" ? `${STEADY_MAX}–${VARIABLE_MAX}%` : `over ${VARIABLE_MAX}%`}
          </div>
        ))}
      </div>

      <div className="h-[260px] text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground">
        <ResponsiveContainer>
          <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
            <ReferenceArea y1={0} y2={STEADY_MAX} fill={BAND_COLOR.steady} fillOpacity={0.12} stroke="none" ifOverflow="hidden" />
            <ReferenceArea y1={STEADY_MAX} y2={VARIABLE_MAX} fill={BAND_COLOR.variable} fillOpacity={0.12} stroke="none" ifOverflow="hidden" />
            <ReferenceArea y1={VARIABLE_MAX} y2={yMax} fill={BAND_COLOR.unstable} fillOpacity={0.12} stroke="none" ifOverflow="hidden" />
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              domain={[0, yMax]}
              ticks={Array.from({ length: yMax / 25 + 1 }, (_, i) => i * 25)}
              tickFormatter={(v: number) => `${v}%`}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip content={<StabilityTooltip />} cursor={{ stroke: "oklch(1 0 0 / 20%)" }} />
            <Line
              type="linear"
              dataKey="cv"
              stroke={LINE}
              strokeWidth={2}
              dot={(props: { cx?: number; cy?: number; payload?: (typeof points)[number]; index?: number }) => {
                const { cx, cy, payload, index } = props;
                if (cx == null || cy == null || !payload?.band) return <g key={index} />;
                return (
                  <circle key={index} cx={cx} cy={cy} r={4.5} fill={BAND_COLOR[payload.band]} stroke="oklch(0.2 0 0)" strokeWidth={1.5} />
                );
              }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
        {flagged.map((o) => (
          <p key={o.name}>
            <span className="text-amber-400 font-medium">{o.name}</span> finished {o.n} issues, more than double the
            rest of its window (a cleanup or batch close?). It pushes up the score for {o.affected.join(", ")}.
          </p>
        ))}
        {unscored > 0 && (
          <p>
            {unscored === 1 ? "One point has" : `${unscored} points have`} no score because there weren't {window}{" "}
            {unit}s with finished work behind {unscored === 1 ? "it" : "them"}.
          </p>
        )}
        <p>
          Variation is the standard deviation of finished issues divided by the average, across {window} {unit}s.
          Won't Do, Duplicate, epics, and subtasks are left out. Headline compares the first and last scored point; a
          change under 5 points counts as no change.
        </p>
      </div>
    </Card>
  );
}
