import { Skeleton } from "@/components/ui/skeleton";

export default { title: "Feedback/Skeleton", component: Skeleton };

export const Row = {
  args: { shape: "circle" },
  argTypes: { shape: { options: ["rect", "circle"] } },
  render: ({ shape }: { shape: "rect" | "circle" }) => (
    <div className="flex max-w-[28rem] items-center gap-sm">
      <Skeleton shape={shape} className="size-(--spacing-control-md)" />
      <div className="flex flex-1 flex-col gap-xs">
        <Skeleton line="body-sm" className="w-2/3" />
        <Skeleton line="label-sm" className="w-1/3" />
      </div>
    </div>
  ),
};
