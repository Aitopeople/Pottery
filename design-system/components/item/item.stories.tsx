import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { sample } from "@/lib/sample";

const name = sample({ en: "Olivia Park", ko: "김하늘" });

export default { title: "Data Display/Item", component: Item };

export const Default = {
  tags: ["reflow"],
  render: () => (
    <Item className="max-w-[28rem]">
      <ItemMedia>
        <Avatar name={name} decorative />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
        <ItemDescription>{sample({ en: "UX designer", ko: "UX 디자이너" })}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button variant="ghost" size="sm">
          {sample({ en: "Invite", ko: "초대" })}
        </Button>
      </ItemActions>
    </Item>
  ),
};
