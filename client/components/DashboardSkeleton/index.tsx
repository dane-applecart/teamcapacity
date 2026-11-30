import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shaped like a dashboard: tabs, four cards, two chart panels. */
export default function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[380px] rounded-xl" />
      <Skeleton className="h-[240px] rounded-xl" />
    </div>
  );
}
