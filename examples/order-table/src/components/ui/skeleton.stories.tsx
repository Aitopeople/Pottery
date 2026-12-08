import { Skeleton } from "@/components/ui/skeleton";

export default { title: "Feedback/Skeleton", component: Skeleton };

export const Row = {
  render: () => (
    <div className="flex max-w-[28rem] items-center gap-sm">
      <Skeleton shape="circle" className="size-(--spacing-control-md)" />
      <div className="flex flex-1 flex-col gap-xs">
        <Skeleton className="h-[0.75rem] w-2/3" />
        <Skeleton className="h-[0.75rem] w-1/3" />
      </div>
    </div>
  ),
};
