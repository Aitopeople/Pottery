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

export const Open = {
  render: () => (
    <NavigationMenu defaultValue="products">
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger>상품</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">전체 상품</NavigationMenuLink>
          <NavigationMenuLink href="#">재고</NavigationMenuLink>
          <NavigationMenuLink href="#">카테고리</NavigationMenuLink>
          <NavigationMenuLink href="#">리뷰</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">고객</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};

export const FocusVisible = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger autoFocus>정산</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">정산 내역</NavigationMenuLink>
          <NavigationMenuLink href="#">세금계산서</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">설정</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};
