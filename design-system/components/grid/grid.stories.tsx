import { sample } from "@/lib/sample";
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

export const IndependentAxes = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Grid container columns={{ base: 1, md: 2, lg: 3 }} rowGap="group" columnGap="inline"
      justifyItems={{ base: "stretch", md: "center", lg: "end" }}>
      {["01", "02", "03", "04", "05", "06"].map(label => <GridItem key={label} className="min-w-0 w-full max-w-[14rem]"><Cell label={label} /></GridItem>)}
    </Grid>
  ),
};

export const CustomTracks = {
  tags: ["reflow"],
  render: () => <Grid container style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)" }} columnGap="xs" rowGap="lg">
    <GridItem containerSpan={12}><Cell label="1 / -1" /></GridItem>
    <GridItem><Cell label="2fr" /></GridItem><GridItem><Cell label="1fr" /></GridItem>
  </Grid>,
};

export const NestedPanel = {
  tags: ["reflow", "narrow"],
  render: () => <Grid container columns={4} className="lg:grid-cols-2">
    <GridItem containerSpan={6}><Cell label="½" /></GridItem>
    <GridItem containerSpan={6}><Cell label="½" /></GridItem>
    <GridItem containerSpan={12}>
      <Grid container className="mx-auto max-w-[320px]" gap="xs">
        <GridItem><Cell label="01" /></GridItem><GridItem><Cell label="02" /></GridItem>
      </Grid>
    </GridItem>
  </Grid>,
};

export const FluidTracks = {
  tags: ["reflow", "narrow"],
  render: () => <Grid container columns={{ base: 1, md: "minmax(0,2fr) minmax(0,1fr)", lg: 3 }}
    gap={{ base: "8px 16px", md: "clamp(12px, 2vw, 28px)" }} rowGap="sm">
    {["01", "02", "03", "04", "05", "06"].map(label => <Cell key={label} label={label}/>)}
  </Grid>,
};

export const SharedLines = {
  tags: ["reflow", "narrow"],
  render: () => {
    const [edition, title, date, place, note] = sample({
      en: ["Field notes  /  08", "Following the tide", "18 May", "Jeju", "At low tide, the stone paths lead out to sea."],
      ko: ["관찰 기록  /  08", "물때를 따라서", "5월 18일", "제주", "물이 빠지면 돌길이 바다까지 이어집니다."],
    });
    return <Grid container columns={{ base: 4, md: 8, lg: 16 }} columnGap="clamp(4px, 1.5cqi, 24px)" rowGap="group">
      <GridItem span="full" className="border-b border-line pb-xs text-label-sm">{edition}</GridItem>
      <GridItem start={{ base: 1, md: 2, lg: 3 }} span={{ base: 4, md: 6, lg: 12 }} subgrid className="gap-y-xs">
        <GridItem span="full" className="text-heading-md">{title}</GridItem>
        <GridItem containerSpan={6} className="border-t border-line pt-xs text-body-sm">{date}</GridItem>
        <GridItem containerSpan={6} className="border-t border-line pt-xs text-body-sm">{place}</GridItem>
      </GridItem>
      <GridItem start={{ base: 1, md: 2, lg: 3 }} span={{ base: 4, md: 6, lg: 12 }} className="text-body-md">{note}</GridItem>
    </Grid>;
  },
};
