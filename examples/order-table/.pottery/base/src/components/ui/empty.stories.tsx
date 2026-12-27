import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Empty",
  component: Empty,
  args: {
    title: sample({ en: "No results found", ko: "검색 결과가 없어요" }),
    description: sample({ en: "Try a different search term or filter.", ko: "검색어나 필터를 바꿔 보세요." }),
  },
};

export const Default = {};
export const WithAction = {
  render: () => (
    <Empty
      title={sample({ en: "No notes yet", ko: "아직 메모가 없어요" })}
      description={sample({ en: "Save your ideas and reminders here.", ko: "아이디어나 할 일을 여기에 적어 보세요." })}
      icon="📝"
      action={<Button>{sample({ en: "New note", ko: "새 메모" })}</Button>}
    />
  ),
};

export const OffsetCopy = {
  args: { align: "end", textAlign: "start", classNames: { title: "w-full max-w-[24rem]", description: "w-full" } },
};
