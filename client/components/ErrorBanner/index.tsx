import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/teams";

type ErrorBannerProps = {
  title: string;
  error: unknown;
  onRetry: () => void;
};

export default function ErrorBanner({ title, error, onRetry }: ErrorBannerProps) {
  return (
    <Card className="p-6 border-destructive flex flex-row items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold text-destructive mb-1">{title}</h2>
        <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </Card>
  );
}
