import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Breadcrumb", component: Breadcrumb };

export const Default = {
  render: () => (
    <Breadcrumb aria-label={sample({ en: "Breadcrumb", ko: "경로" })}>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">{sample({ en: "Home", ko: "홈" })}</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbLink href="#">{sample({ en: "Documents", ko: "문서" })}</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>{sample({ en: "Meeting notes", ko: "회의록" })}</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const FocusVisible = {
  render: () => (
    <Breadcrumb aria-label={sample({ en: "Breadcrumb", ko: "경로" })}>
      <BreadcrumbItem>
        <BreadcrumbLink href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
          {sample({ en: "Home", ko: "홈" })}
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>{sample({ en: "Documents", ko: "문서" })}</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};
