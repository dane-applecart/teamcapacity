import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

type MetricCardProps = {
  label: string;
  icon: ReactNode;
  value: ReactNode;
  unit?: string;
  detail?: ReactNode;
};

export default function MetricCard({ label, icon, value, unit, detail }: MetricCardProps) {
  return (
    <Card className="p-4 gap-0">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
      </div>
      <div className="text-2xl font-bold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
      </div>
      {detail && <div className="text-xs text-muted-foreground mt-0.5">{detail}</div>}
    </Card>
  );
}
