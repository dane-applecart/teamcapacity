import { Icon } from "@/components/ui/icon";

type DataNoticeProps = {
  messages: string[];
};

/** Explains why a team's numbers may be incomplete. Renders nothing when all is well. */
export default function DataNotice({ messages }: DataNoticeProps) {
  if (!messages.length) return null;
  return (
    <div className="flex gap-3 rounded-lg border border-chart-3/40 bg-chart-3/10 px-4 py-3 text-sm">
      <Icon icon="triangle-alert" className="w-4 h-4 mt-0.5 shrink-0 text-chart-3" />
      <div className="space-y-1">
        {messages.map((m) => (
          <p key={m}>{m}</p>
        ))}
      </div>
    </div>
  );
}
