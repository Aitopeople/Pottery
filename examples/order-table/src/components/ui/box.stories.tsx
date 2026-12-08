import { Box } from "@/components/ui/box";
import { sample } from "@/lib/sample";

export default { title: "Layout/Box", component: Box };

export const Default = {
  render: () => (
    <Box p={{ base: "sm", lg: "lg" }} className="rounded-md border border-dashed border-line-strong text-body-sm text-fg-subtle">
      {sample({ en: "p = sm, lg from lg up", ko: "p = sm, lg 이상 lg" })}
    </Box>
  ),
};
