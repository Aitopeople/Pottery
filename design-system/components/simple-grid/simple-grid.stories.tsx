import { SimpleGrid } from "@/components/ui/simple-grid";
import { sample } from "@/lib/sample";

export default { title: "Layout/SimpleGrid", component: SimpleGrid };

export const Cards = {
  tags: ["reflow"],
  args: { minChildWidth: "sm", gap: "sm" },
  argTypes: { gap: { options: ["none", "3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] }, minChildWidth: { options: ["sm", "md", "lg"] } },
  render: (args: React.ComponentProps<typeof SimpleGrid>) => (
    <SimpleGrid {...args}>
      {sample({ en: ["Documents", "Photos", "Videos", "Audio"], ko: ["문서", "사진", "동영상", "오디오"] }).map((t) => (
        <div key={t} className="rounded-md border border-line p-md text-body-sm">
          {t}
        </div>
      ))}
    </SimpleGrid>
  ),
};

export const MinChildWidths = {
  tags: ["reflow"],
  render: () => (
    <div className="flex flex-col gap-lg">
      {(["sm", "md", "lg"] as const).map((w) => (
        <SimpleGrid key={w} minChildWidth={w} gap="sm">
          {sample({ en: ["Min width", w, "Cell", "Cell"], ko: ["최소 너비", w, "칸", "칸"] }).map((t, i) => (
            <div key={i} className="rounded-md border border-line p-md text-body-sm">
              {t}
            </div>
          ))}
        </SimpleGrid>
      ))}
    </div>
  ),
};

export const SparseTracks = {
  tags: ["reflow"],
  render: () => <div className="flex flex-col gap-lg">
    {(["auto-fill", "auto-fit"] as const).map((repeat, i) => <div key={repeat}>
      <p className="mb-xs text-label-sm">{sample({
        en: ["Keep empty columns", "Share available width"], ko: ["빈 열 유지", "남은 너비 나누기"],
      })[i]}</p>
      <SimpleGrid minChildWidth="sm" repeat={repeat} columnGap="group" rowGap="related">
        {sample({ en: ["Recordings", "Transcripts"], ko: ["현장 녹음", "녹취록"] }).map(label =>
          <div className="border border-line p-md text-body-sm" key={label}>{label}</div>)}
      </SimpleGrid>
    </div>)}
  </div>,
};

export const ColumnFlow = {
  render: () => <SimpleGrid columnWidth="12rem" columnGap="lg">
    {sample({ en: ["Morning walk", "Tiles and shadows on the wall", "Stairs", "High tide", "Last train home", "Night sky"],
      ko: ["아침 산책", "벽에 비친 타일과 그림자", "계단", "밀물", "집으로 가는 막차", "밤하늘"] })
      .map((title, i) => <p key={title} className="mb-sm">{i + 1}. {title}</p>)}
  </SimpleGrid>,
};
