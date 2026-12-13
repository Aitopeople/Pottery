import { Box, type Space } from "@/components/ui/box";
import { sample } from "@/lib/sample";

export default { title: "Layout/Box", component: Box };

export const Default = {
  args: { base: "sm", lg: "lg" },
  argTypes: { base: { options: ["none", "3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] }, lg: { options: ["none", "3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] } },
  render: ({ base, lg }: { base: Space; lg: Space }) => (
    <Box p={{ base, lg }} className="rounded-md border border-dashed border-line-strong text-body-sm text-fg-subtle">
      {sample({ en: `p = ${base}, ${lg} from lg up`, ko: `p = ${base}, lg 이상 ${lg}` })}
    </Box>
  ),
};
