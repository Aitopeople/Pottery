import { SimpleGrid } from "@/components/ui/simple-grid";

export default { title: "Layout/SimpleGrid", component: SimpleGrid };

export const Cards = {
  render: () => (
    <SimpleGrid minChildWidth="sm" gap="sm">
      {["오늘 주문", "배송 중", "지연", "취소"].map((t) => (
        <div key={t} className="rounded-md border border-line p-md text-body-sm">
          {t}
        </div>
      ))}
    </SimpleGrid>
  ),
};
