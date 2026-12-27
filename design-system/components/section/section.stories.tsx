import { Section } from "@/components/ui/section";
import { sample } from "@/lib/sample";

export default { title: "Layout/Section", component: Section };

export const Default = {
  render: () => (
    <div className="divide-y divide-line">
      <Section spacing="auto">
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Summary", ko: "요약" })}</h2>
      </Section>
      <Section spacing="auto">
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Recent activity", ko: "최근 활동" })}</h2>
      </Section>
    </div>
  ),
};

export const ParentSpacing = {
  tags: ["reflow"],
  render: () => (
    <div className="grid gap-lg md:grid-cols-2">
      <Section><h2>{sample({ en: "In progress", ko: "진행 중" })}</h2></Section>
      <Section className="text-end"><h2>{sample({ en: "Completed", ko: "완료" })}</h2></Section>
    </div>
  ),
};
