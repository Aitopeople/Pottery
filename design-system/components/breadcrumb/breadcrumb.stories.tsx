import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from "@/components/ui/breadcrumb";

export default { title: "Navigation/Breadcrumb", component: Breadcrumb };

export const Default = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">운영</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">주문</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>ORD-1207-0004</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const FocusVisible = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbItem>
        <BreadcrumbLink href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
          운영
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>주문</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};
