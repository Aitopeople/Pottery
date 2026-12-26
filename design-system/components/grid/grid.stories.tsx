import { Grid, GridItem } from "@/components/ui/grid";

const Cell = ({ label }: { label: string }) => <div className="rounded-sm bg-surface-muted py-xs text-center text-label-sm">{label}</div>;

export default { title: "Layout/Grid", component: Grid };

export const Default = {
  args: { gap: "xs" },
  argTypes: { gap: { options: ["none", "2xs", "xs", "sm", "md", "lg", "xl"] } },
  render: (args: import("react").ComponentProps<typeof Grid>) => (
    <Grid {...args} columns={{ base: 4, lg: 12 }}>
      <GridItem span={4}>
        <Cell label="span 4" />
      </GridItem>
      <GridItem span={{ base: 4, lg: 8 }}>
        <Cell label="4 → 8" />
      </GridItem>
    </Grid>
  ),
};

export const Container = {
  tags: ["narrow", "reflow"],
  args: { align: "start" },
  argTypes: { align: { options: ["start", "stretch"] } },
  render: ({ align }: import("react").ComponentProps<typeof Grid>) => (
    <Grid container align={align} gap={{ base: "xs", md: "sm", lg: "md" }}>
      {[8, 4, 6, 6].map((n, i) => (
        <GridItem key={i} containerSpan={n as 8 | 4 | 6}><Cell label={String(n)} /></GridItem>
      ))}
    </Grid>
  ),
};
