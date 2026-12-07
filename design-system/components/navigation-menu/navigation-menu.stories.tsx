import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger } from "@/components/ui/navigation-menu";

export default { title: "Navigation/Navigation Menu", component: NavigationMenu };

export const Default = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger>주문</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">전체 주문</NavigationMenuLink>
          <NavigationMenuLink href="#">취소·반품</NavigationMenuLink>
          <NavigationMenuLink href="#">배송 현황</NavigationMenuLink>
          <NavigationMenuLink href="#">정산</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">상품</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};
