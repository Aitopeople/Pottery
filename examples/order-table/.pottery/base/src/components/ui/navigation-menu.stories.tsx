import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Navigation Menu", component: NavigationMenu };

export const Default = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger>{sample({ en: "Orders", ko: "주문" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "All orders", ko: "전체 주문" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Cancellations & returns", ko: "취소·반품" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Shipping status", ko: "배송 현황" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Settlements", ko: "정산" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Products", ko: "상품" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};
