import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { sample } from "@/lib/sample";

export default { title: "Layout/Page shell", component: PageShell };

export const Default = {
  render: () => (
    <PageShell title={sample({ en: "Orders", ko: "주문 운영" })} description={sample({ en: "23 orders today", ko: "오늘 들어온 주문 23건" })} actions={<Button>{sample({ en: "New order", ko: "주문 등록" })}</Button>}>
      <Section>
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Recent orders", ko: "최근 주문" })}</h2>
      </Section>
    </PageShell>
  ),
};
