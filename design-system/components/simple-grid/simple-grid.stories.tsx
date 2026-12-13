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
