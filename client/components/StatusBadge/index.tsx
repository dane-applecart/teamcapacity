import { Badge } from "@/components/ui/badge";

/** Done = green, in progress or in review = blue, everything else neutral. */
export default function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const tone =
    s === "done" || s === "closed" || s === "resolved"
      ? "bg-emerald-600 text-white hover:bg-emerald-600"
      : s.includes("progress") || s.includes("review")
        ? "bg-blue-600 text-white hover:bg-blue-600"
        : "";
  return (
    <Badge variant={tone ? "default" : "outline"} className={`text-xs whitespace-nowrap ${tone}`}>
      {status}
    </Badge>
  );
}
