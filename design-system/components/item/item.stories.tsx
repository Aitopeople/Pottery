import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle, type ItemProps } from "@/components/ui/item";
import { sample } from "@/lib/sample";

const name = sample({ en: "Olivia Park", ko: "김하늘" });

export default { title: "Data Display/Item", component: Item };

export const Default = {
  tags: ["reflow"],
  render: ({ variant }: ItemProps) => (
    <Item variant={variant} className="max-w-[28rem]">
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

export const Plain = { ...Default, tags: ["reflow"], args: { variant: "plain" as const } };
export const Muted = { ...Default, tags: ["reflow"], args: { variant: "muted" as const } };
export const Outlined = { ...Default, tags: ["reflow"], args: { variant: "outlined" as const } };

export const Profile = {
  tags: ["reflow"],
  render: () => (
    <Item direction="column" align="center" className="text-center">
      <ItemMedia><Avatar name={name} decorative /></ItemMedia>
      <ItemContent><ItemTitle>{name}</ItemTitle><ItemDescription>{sample({ en: "Designer", ko: "디자이너" })}</ItemDescription></ItemContent>
      <ItemActions><Button variant="secondary">{sample({ en: "Invite", ko: "초대" })}</Button></ItemActions>
    </Item>
  ),
};

export const TrailingMedia = {
  render: () => (
    <Item direction="row-reverse" variant="plain">
      <ItemMedia><Avatar name={name} decorative /></ItemMedia>
      <ItemContent className="text-end"><ItemTitle>{name}</ItemTitle></ItemContent>
    </Item>
  ),
};

export const LocalDirection = {
  tags: ["narrow", "reflow"],
  render: () => <Item variant="plain" className="flex-col items-end text-end md:flex-row md:items-center md:text-start">
    <ItemContent><ItemTitle>{name}</ItemTitle></ItemContent>
    <ItemActions><Button variant="secondary">{sample({ en: "View", ko: "보기" })}</Button></ItemActions>
  </Item>,
};
