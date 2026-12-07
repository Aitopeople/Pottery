import { HStack, Stack } from "@/components/ui/stack";

const Box = ({ label }: { label: string }) => <div className="rounded-md border border-line bg-surface-subtle px-md py-xs text-body-sm text-fg">{label}</div>;

export default {
  title: "Layout/Stack",
  component: Stack,
};

export const Column = {
  render: () => (
    <Stack gap="sm">
      <Box label="첫째" />
      <Box label="둘째" />
      <Box label="셋째" />
    </Stack>
  ),
};

export const Row = {
  render: () => (
    <HStack gap={{ base: "xs", lg: "md" }}>
      <Box label="필터" />
      <Box label="정렬" />
      <Box label="내보내기" />
    </HStack>
  ),
};
