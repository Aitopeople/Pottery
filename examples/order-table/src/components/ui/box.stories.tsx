import { Box } from "@/components/ui/box";

export default { title: "Layout/Box", component: Box };

export const Default = {
  render: () => (
    <Box p={{ base: "sm", lg: "lg" }} className="rounded-md border border-dashed border-line-strong text-body-sm text-fg-subtle">
      p = sm, lg 이상 lg
    </Box>
  ),
};
