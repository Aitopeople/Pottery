import { Flex } from "@/components/ui/flex";

const Box = ({ label }: { label: string }) => <div className="rounded-md bg-surface-muted px-md py-xs text-body-sm">{label}</div>;

export default { title: "Layout/Flex", component: Flex };

export const Between = {
  render: () => (
    <Flex justify="between" align="center" gap="sm">
      <Box label="왼쪽" />
      <Box label="오른쪽" />
    </Flex>
  ),
};
