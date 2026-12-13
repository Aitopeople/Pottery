import { Section } from "@/components/ui/section";
import { sample } from "@/lib/sample";

export default { title: "Layout/Section", component: Section };

export const Default = {
  render: () => (
    <div className="divide-y divide-line">
      <Section>
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Summary", ko: "요약" })}</h2>
      </Section>
      <Section>
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Recent activity", ko: "최근 활동" })}</h2>
      </Section>
    </div>
  ),
};
