import { SimpleGrid } from "@/components/ui/simple-grid";
import { sample } from "@/lib/sample";

export default { title: "Layout/SimpleGrid", component: SimpleGrid };

export const Cards = {
  render: () => (
    <SimpleGrid minChildWidth="sm" gap="sm">
      {sample({ en: ["Today's orders", "Shipping", "Delayed", "Canceled"], ko: ["오늘 주문", "배송 중", "지연", "취소"] }).map((t) => (
        <div key={t} className="rounded-md border border-line p-md text-body-sm">
          {t}
        </div>
      ))}
    </SimpleGrid>
  ),
};
