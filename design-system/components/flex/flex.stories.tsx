import { Flex } from "@/components/ui/flex";
import { sample } from "@/lib/sample";

const Box = ({ label }: { label: string }) => <div className="rounded-md bg-surface-muted px-md py-xs text-body-sm">{label}</div>;

export default { title: "Layout/Flex", component: Flex };

export const Between = {
  args: { direction: "row", justify: "between", align: "center", gap: "sm", wrap: false },
  argTypes: {
    gap: { options: ["none", "3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] },
    direction: { options: ["row", "column", "row-reverse", "column-reverse"] },
    justify: { options: ["start", "center", "end", "between", "around"] },
    align: { options: ["start", "center", "end", "stretch", "baseline"] },
  },
  render: (args: React.ComponentProps<typeof Flex>) => (
    <Flex {...args}>
      <Box label={sample({ en: "Left", ko: "왼쪽" })} />
      <Box label={sample({ en: "Right", ko: "오른쪽" })} />
    </Flex>
  ),
};
