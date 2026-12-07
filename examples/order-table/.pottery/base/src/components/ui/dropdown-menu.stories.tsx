import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default {
  title: "Components/Dropdown Menu",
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
