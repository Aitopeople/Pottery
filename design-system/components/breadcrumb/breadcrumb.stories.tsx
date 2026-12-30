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

import { useState } from "react";

function LongPath() {
  const [show, reveal] = useState(false);
  return <Breadcrumb aria-label={sample({en:"Path",ko:"경로"})}>
    <BreadcrumbItem><BreadcrumbLink href="#home">{sample({en:"Home",ko:"홈"})}</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbItem><button type="button" className="p-xs text-body-sm" aria-expanded={show} onClick={()=>reveal(!show)}>
      {show ? sample({en:"Collapse",ko:"접기"}) : sample({en:"Show path",ko:"경로 펼치기"})}
    </button></BreadcrumbItem>
    {show && <BreadcrumbItem><BreadcrumbLink href="#reports">{sample({en:"Reports",ko:"보고서"})}</BreadcrumbLink></BreadcrumbItem>}
    {show && <BreadcrumbItem><BreadcrumbLink href="#year">2026</BreadcrumbLink></BreadcrumbItem>}
    <BreadcrumbItem><BreadcrumbPage>{sample({en:"December",ko:"12월"})}</BreadcrumbPage></BreadcrumbItem>
  </Breadcrumb>;
}
export const ExpandedPath = {render:()=> <LongPath/>};
