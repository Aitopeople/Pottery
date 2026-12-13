import { Badge } from "@/components/ui/badge";
import { Wrap } from "@/components/ui/wrap";
import { sample } from "@/lib/sample";

export default { title: "Layout/Wrap", component: Wrap };

export const Tags = {
  args: { gap: "xs" },
  argTypes: { gap: { options: ["none", "3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] } },
  render: (args: React.ComponentProps<typeof Wrap>) => (
    <Wrap {...args} className="max-w-[16rem]">
      {sample({
        en: ["Design", "Writing", "Photography", "Music", "Architecture", "Film", "Illustration"],
        ko: ["디자인", "글쓰기", "사진", "음악", "건축", "영화", "일러스트레이션"],
      }).map((t) => (
        <Badge key={t}>{t}</Badge>
      ))}
    </Wrap>
  ),
};
