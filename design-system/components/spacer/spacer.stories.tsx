import { Button } from "@/components/ui/button";
import { Spacer } from "@/components/ui/spacer";

export default { title: "Layout/Spacer", component: Spacer };

export const Default = {
  render: () => (
    <div className="flex items-center gap-sm rounded-md border border-line p-sm">
      <span className="text-body-sm font-medium">주문 23건</span>
      <Spacer />
      <Button size="sm">주문 등록</Button>
    </div>
  ),
};
