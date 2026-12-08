import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default {
  title: "Overlay/Dropdown Menu",
  component: DropdownMenu,
};

export const Default = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>주문 작업</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>송장 출력</DropdownMenuItem>
        <DropdownMenuItem>배송 상태 변경</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">주문 취소</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Open = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>상품 작업</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>복제</DropdownMenuItem>
        <DropdownMenuItem>판매 중지</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">상품 삭제</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Disabled = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>주문 작업</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>송장 출력</DropdownMenuItem>
        <DropdownMenuItem disabled>환불 (결제 확인 중)</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">주문 취소</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
