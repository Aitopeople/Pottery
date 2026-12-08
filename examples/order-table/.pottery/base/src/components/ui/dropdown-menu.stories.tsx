import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Dropdown Menu",
  component: DropdownMenu,
};

export const Default = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "Order actions", ko: "주문 작업" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Print shipping label", ko: "송장 출력" })}</DropdownMenuItem>
        <DropdownMenuItem>{sample({ en: "Change shipping status", ko: "배송 상태 변경" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Cancel order", ko: "주문 취소" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
