import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { sample } from "@/lib/sample";

const name = sample({ en: "Olivia Park", ko: "김하늘" });

export default { title: "Data Display/Item", component: Item };

export const Default = {
  render: () => (
    <Item className="max-w-[28rem]">
      <ItemMedia>
        <Avatar name={name} decorative />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
        <ItemDescription>{sample({ en: "Operations · Handling 12 orders", ko: "운영팀 · 주문 12건 처리 중" })}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button variant="ghost" size="sm">
          {sample({ en: "Assign", ko: "배정" })}
        </Button>
      </ItemActions>
    </Item>
  ),
};
