import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Navigation Menu", component: NavigationMenu };

export const Default = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger>{sample({ en: "Guides", ko: "가이드" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "Getting started", ko: "시작하기" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Installation", ko: "설치" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Theming", ko: "테마 설정" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Resources", ko: "자료실" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Components", ko: "컴포넌트" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};

export const Open = {
  tags: ["reflow"],
  render: () => (
    <NavigationMenu defaultValue="components">
      <NavigationMenuItem value="components">
        <NavigationMenuTrigger>{sample({ en: "Components", ko: "컴포넌트" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "All components", ko: "전체 컴포넌트" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Forms", ko: "입력" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Navigation", ko: "탐색" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Layout", ko: "레이아웃" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Guides", ko: "가이드" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};

export const FocusVisible = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger autoFocus>{sample({ en: "Resources", ko: "자료실" })}</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#">{sample({ en: "Examples", ko: "예제" })}</NavigationMenuLink>
          <NavigationMenuLink href="#">{sample({ en: "Templates", ko: "템플릿" })}</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#">{sample({ en: "Settings", ko: "설정" })}</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  ),
};
