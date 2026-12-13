import { HStack, Stack } from "@/components/ui/stack";
import { sample } from "@/lib/sample";

const Box = ({ label }: { label: string }) => <div className="rounded-md border border-line bg-surface-subtle px-md py-xs text-body-sm text-fg">{label}</div>;

export default {
  title: "Layout/Stack",
  component: Stack,
};

export const Column = {
  args: { direction: "column", gap: "sm", align: "stretch", wrap: false },
  argTypes: { gap: { options: ["none", "2xs", "xs", "sm", "md", "lg", "xl"] }, direction: { options: ["row", "column"] }, align: { options: ["stretch", "start", "center", "end"] } },
  render: (args: import("react").ComponentProps<typeof Stack>) => (
    <Stack {...args}>
      <Box label={sample({ en: "First", ko: "첫째" })} />
      <Box label={sample({ en: "Second", ko: "둘째" })} />
      <Box label={sample({ en: "Third", ko: "셋째" })} />
    </Stack>
  ),
};

export const Row = {
  tags: ["reflow"],
  render: () => (
    <HStack wrap gap={{ base: "xs", lg: "md" }}>
      <Box label={sample({ en: "Filter", ko: "필터" })} />
      <Box label={sample({ en: "Sort", ko: "정렬" })} />
      <Box label={sample({ en: "Export", ko: "내보내기" })} />
    </HStack>
  ),
};
