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

export const ResponsiveInsets = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Box width="full" maxWidth="measure" px={{ base: "sm", md: "inset" }} py="group"
      textAlign={{ base: "center", md: "start", lg: "end" }} className="mx-auto rounded-lg bg-surface-muted">
      <strong className="text-section-title">{sample({ en: "Open studio", ko: "오픈 스튜디오" })}</strong>
      <p className="mt-xs text-body-sm">{sample({ en: "Drop in on Saturday to watch a wheel demonstration.", ko: "토요일에는 공방에서 물레 시연을 볼 수 있어요." })}</p>
    </Box>
  ),
};

import { LayoutScope } from "@/components/ui/box-scope";

export const LocalDensity = { render: () => <div className="grid w-full max-w-sm gap-sm">
  {(["compact","regular","spacious"] as const).map((density,i)=><LayoutScope key={density} density={density} surface={i===1?"default":"subtle"} className="p-sm">
    <label className="grid gap-xs text-body-sm">
      {sample({en:["Compact","Regular","Spacious"],ko:["조밀하게","기본","여유 있게"]})[i]}
      <input className="h-control-md rounded-sm border border-line-strong bg-surface px-xs" defaultValue={sample({en:"Workshop",ko:"워크숍"})}/>
    </label>
  </LayoutScope>)}
</div> };
