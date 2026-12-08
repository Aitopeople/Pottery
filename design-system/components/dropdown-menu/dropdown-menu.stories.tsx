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

export const Open = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "Product actions", ko: "상품 작업" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Duplicate", ko: "복제" })}</DropdownMenuItem>
        <DropdownMenuItem>{sample({ en: "Stop selling", ko: "판매 중지" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Delete product", ko: "상품 삭제" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Disabled = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "Order actions", ko: "주문 작업" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Print shipping label", ko: "송장 출력" })}</DropdownMenuItem>
        <DropdownMenuItem disabled>{sample({ en: "Refund (confirming payment)", ko: "환불 (결제 확인 중)" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Cancel order", ko: "주문 취소" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
