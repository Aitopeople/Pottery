import { Section } from "@/components/ui/section";

export default { title: "Layout/Section", component: Section };

export const Default = {
  render: () => (
    <div className="divide-y divide-line">
      <Section>
        <h2 className="text-heading-sm font-semibold">요약</h2>
      </Section>
      <Section>
        <h2 className="text-heading-sm font-semibold">최근 주문</h2>
      </Section>
    </div>
  ),
};
