import * as React from "react";
import { Pagination, PaginationLinks } from "@/components/ui/pagination";
import { sample } from "@/lib/sample";

const labels = sample({
  en: undefined,
  ko: { navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" },
});

function Controlled({ pageCount }: { pageCount: number }) {
  const [page, setPage] = React.useState(3);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} labels={labels} />;
}

export default {
  title: "Navigation/Pagination",
  component: Pagination,
};

export const Default = {
  args: { pageCount: 12 },
  argTypes: { pageCount: { control: { type: "number", min: 3, max: 1000 } } },
  render: ({ pageCount }: { pageCount: number }) => <Controlled pageCount={pageCount} />,
};
export const FewPages = { render: () => <Controlled pageCount={3} /> };
export const FirstPage = { render: () => <Pagination page={1} pageCount={12} onPageChange={() => {}} labels={labels} /> };
export const LastPage = { render: () => <Pagination page={12} pageCount={12} onPageChange={() => {}} labels={labels} /> };
export const NoPages = { render: () => <Pagination page={1} pageCount={0} onPageChange={() => {}} labels={labels} /> };

export const Pending = { args: { page: 2, pageCount: 8, pending: true, onPageChange: () => {}, labels } };
export const Summary = { args: { page: 2, pageCount: 8, visiblePages: 0, onPageChange: () => {}, labels } };

export const Links = { render: () => <PaginationLinks page={8} pageCount={16} labels={labels} href={page => `?page=${page}`} /> };

import { PageSize, PageJump } from "@/components/ui/pagination-controls";

function OpenResult() {
  const [page, go] = React.useState(1);
  const [size, change] = React.useState(10);
  return <div className="grid w-full gap-sm">
    <PageSize label={sample({en:"Rows",ko:"페이지당 항목"})} sizes={[10,20]} value={size} onSizeChange={n => {change(n);go(1);}} />
    <Pagination page={page} onPageChange={go} hasNext={page*size < 39}
      summary={<>{(page-1)*size+1}–{Math.min(page*size,39)}</>} />
  </div>;
}
function Jump() {
  const [page, go] = React.useState(1);
  return <div className="grid w-full gap-xs">
    <label>{sample({en:"Go to page",ko:"페이지 이동"})} <PageJump page={page} pageCount={80} label={sample({en:"Page",ko:"페이지"})} className="rounded-sm border border-line p-xs" onPageChange={go}/></label>
    <Pagination page={page} pageCount={80} onPageChange={go}/>
  </div>;
}
export const UnknownTotal = { render: () => <OpenResult /> };
export const DirectJump = { render: () => <Jump /> };
