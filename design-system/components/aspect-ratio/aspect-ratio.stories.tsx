import { AspectRatio } from "@/components/ui/aspect-ratio";

export default { title: "Foundation/Aspect Ratio", component: AspectRatio };

export const Wide = {
  render: () => (
    <AspectRatio ratio={16 / 9} className="max-w-[20rem] rounded-md bg-surface-muted">
      <span className="absolute inset-0 flex items-center justify-center text-body-sm text-fg-subtle">16:9</span>
    </AspectRatio>
  ),
};
