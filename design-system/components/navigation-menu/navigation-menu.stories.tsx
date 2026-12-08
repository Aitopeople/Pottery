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

export const Open = {
  render: () => (
    <NavigationMenu defaultValue="products">
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger>{sample({ en: "Products", ko: "상품" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "All products", ko: "전체 상품" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Inventory", ko: "재고" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Categories", ko: "카테고리" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Reviews", ko: "리뷰" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Customers", ko: "고객" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};

export const FocusVisible = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger autoFocus>{sample({ en: "Settlements", ko: "정산" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "Settlement history", ko: "정산 내역" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Tax invoices", ko: "세금계산서" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Settings", ko: "설정" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};
