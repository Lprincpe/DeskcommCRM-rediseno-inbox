import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <Skeleton className="invisible h-8 w-48" />
      <Skeleton className="invisible h-32 w-full" />
      <Skeleton className="invisible h-32 w-full" />
    </div>
  );
}
