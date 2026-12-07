import { Grid, GridItem } from "@/components/ui/grid";

const Cell = ({ label }: { label: string }) => <div className="rounded-sm bg-surface-muted py-xs text-center text-label-sm">{label}</div>;

export default { title: "Layout/Grid", component: Grid };

export const Default = {
  render: () => (
    <Grid columns={{ base: 4, lg: 12 }} gap="xs">
      <GridItem span={4}>
        <Cell label="span 4" />
      </GridItem>
      <GridItem span={8}>
        <Cell label="span 8" />
      </GridItem>
    </Grid>
  ),
};
