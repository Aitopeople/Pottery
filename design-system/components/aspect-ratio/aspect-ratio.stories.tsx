import { AspectRatio } from "@/components/ui/aspect-ratio";

export default { title: "Foundation/Aspect Ratio", component: AspectRatio };

export const Wide = {
  args: { ratio: "16:9" },
  argTypes: { ratio: { options: ["16:9", "4:3", "1:1"] } },
  render: ({ ratio }: { ratio: string }) => (
    <AspectRatio ratio={ratio === "16:9" ? 16 / 9 : ratio === "4:3" ? 4 / 3 : 1} className="max-w-[20rem] rounded-md bg-surface-muted">
      <span className="absolute inset-0 flex items-center justify-center text-body-sm text-fg-subtle">{ratio}</span>
    </AspectRatio>
  ),
};
