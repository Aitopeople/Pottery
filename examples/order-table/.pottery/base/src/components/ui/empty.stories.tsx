import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";

export default {
  title: "Feedback/Empty",
  component: Empty,
  args: { title: "조건에 맞는 주문이 없다", description: "검색어나 필터를 바꿔 다시 찾아본다." },
};

export const Default = {};
export const WithAction = {
  render: () => <Empty title="아직 등록한 상품이 없다" description="첫 상품을 등록하면 주문을 받을 수 있다." icon="📦" action={<Button>상품 등록</Button>} />,
};
