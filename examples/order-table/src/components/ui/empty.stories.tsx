import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Empty",
  component: Empty,
  args: {
    title: sample({ en: "No orders match your filters", ko: "조건에 맞는 주문이 없다" }),
    description: sample({ en: "Try a different search term or filter.", ko: "검색어나 필터를 바꿔 다시 찾아본다." }),
  },
};

export const Default = {};
export const WithAction = {
  render: () => (
    <Empty
      title={sample({ en: "No products yet", ko: "아직 등록한 상품이 없다" })}
      description={sample({ en: "Add your first product to start taking orders.", ko: "첫 상품을 등록하면 주문을 받을 수 있다." })}
      icon="📦"
      action={<Button>{sample({ en: "Add product", ko: "상품 등록" })}</Button>}
    />
  ),
};
