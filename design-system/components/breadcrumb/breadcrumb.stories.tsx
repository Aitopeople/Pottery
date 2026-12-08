import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Breadcrumb", component: Breadcrumb };

export const Default = {
  render: () => (
    <Breadcrumb aria-label={sample({ en: "Breadcrumb", ko: "경로" })}>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">{sample({ en: "Operations", ko: "운영" })}</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">{sample({ en: "Orders", ko: "주문" })}</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>ORD-1207-0004</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const FocusVisible = {
  render: () => (
    <Breadcrumb aria-label={sample({ en: "Breadcrumb", ko: "경로" })}>
      <BreadcrumbItem>
        <BreadcrumbLink href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
          {sample({ en: "Operations", ko: "운영" })}
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>{sample({ en: "Orders", ko: "주문" })}</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};
