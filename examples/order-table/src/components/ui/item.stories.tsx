import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";

export default { title: "Data Display/Item", component: Item };

export const Default = {
  render: () => (
    <Item className="max-w-[28rem]">
      <ItemMedia>
        <Avatar name="김하늘" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>김하늘</ItemTitle>
        <ItemDescription>운영팀 · 주문 12건 처리 중</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button variant="ghost" size="sm">
          배정
        </Button>
      </ItemActions>
    </Item>
  ),
};
