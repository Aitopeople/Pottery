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
